import Link from "next/link";
export const metadata = {
  title: "Page not found",
  description: "This page is unavailable.",
};
export default function Missing() {
  return (
    <div className="wrap section">
      <h1>404 · Page not found</h1>
      <Link className="link" href="/">
        Back to home →
      </Link>
    </div>
  );
}
