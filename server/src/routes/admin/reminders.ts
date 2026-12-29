import { Enquiry } from "../../models";
import { ready, send } from "../../mail";
type Staff = { name: string; role: string; email?: string };
export const dueFilter = () => ({
  stage: { $nin: ["Won", "Lost"] },
  next: { $lte: new Date(), $ne: null },
});
export async function notifyDue(staff: Staff[]) {
  if (!ready() || process.env.STAFF_REMINDERS !== "true") return;
  await notifyWindow(staff, false);
  if (process.env.STAFF_ADVANCE_REMINDERS === "true")
    await notifyWindow(staff, true);
}
async function notifyWindow(staff: Staff[], advance: boolean) {
  const marker = advance ? "advanceReminder" : "reminded";
  const now = new Date();
  const leads = await Enquiry.find({
    ...dueFilter(),
    ...(advance
      ? { next: { $gt: now, $lte: new Date(now.getTime() + 3600000) } }
      : {}),
    $expr: { $ne: [{ $ifNull: ["$" + marker, null] }, "$next"] },
  })
    .select("name interest assigned next")
    .lean();
  for (const row of leads) {
    const l = row as typeof row & {
      assigned?: string;
      name: string;
      interest: string;
      next: Date;
    };
    const to =
      staff.find((u) => u.name === l.assigned)?.email ||
      staff.find((u) => u.role === "owner" && u.email)?.email;
    if (!to) continue;
    const claim = { _id: l._id, next: l.next, assigned: l.assigned ?? null };
    if (
      !(await Enquiry.findOneAndUpdate(
        {
          ...claim,
          stage: { $nin: ["Won", "Lost"] },
          [marker]: { $ne: l.next },
        },
        { $set: { [marker]: l.next } },
      ))
    )
      continue;
    try {
      await send(
        to,
        advance
          ? "RRR Engineering | Follow-up within an hour"
          : "RRR Engineering | Follow-up due",
        l.name +
          " · " +
          l.interest +
          "\nDue " +
          l.next.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) +
          " IST. Open Sales desk to record the outcome.",
      );
    } catch {
      await Enquiry.updateOne(
        { ...claim, reminded: l.next },
        { $unset: { [marker]: 1 } },
      );
      console.error("Staff reminder failed");
    }
  }
}
