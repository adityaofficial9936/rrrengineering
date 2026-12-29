import { Schema, model } from "mongoose";
function make(name: string, fields: Record<string, unknown>) {
  return model(
    name,
    new Schema(
      {
        ...fields,
        isActive: { type: Boolean, default: true },
        order: { type: Number, default: 0 },
        createdBy: Schema.Types.ObjectId,
        updatedBy: Schema.Types.ObjectId,
      },
      { timestamps: true },
    ),
  );
}
const common = { slug: { type: String, unique: true }, name: String };
export const catalog = {
  products: make("Product", {
    ...common,
    category: String,
    brand: String,
    shortDescription: String,
    description: String,
    images: [String],
    capacityKVA: Number,
    phase: String,
    type: String,
    fuelType: String,
    specs: [{ label: String, value: String }],
    features: [String],
    applications: [String],
    isFeatured: Boolean,
    brochure: String,
    imageAlt: String,
    archived: Boolean,
    draft: Schema.Types.Mixed,
    seo: { title: String, description: String },
  }),
  categories: make("Category", common),
  services: make("Service", {
    ...common,
    category: String,
    description: String,
  }),
  projects: make("Project", {
    ...common,
    category: String,
    before: String,
    after: String,
    images: [String],
  }),
  testimonials: make("Testimonial", {
    ...common,
    quote: String,
    approved: { type: Boolean, default: false },
  }),
  settings: make("Settings", {
    ...common,
    phones: [String],
    wa: String,
    hours: String,
    emails: [String],
    address: String,
  }),
};
export const Enquiry = make("Enquiry", {
  name: String,
  phone: String,
  email: String,
  interest: String,
  city: String,
  message: String,
  requirement: String,
  assigned: String,
  stage: { type: String, default: "New" },
  next: Date,
  reminded: Date,
  advanceReminder: Date,
  feedback: [
    {
      at: Date,
      user: String,
      channel: String,
      rating: Number,
      comment: String,
    },
  ],
  history: [{ at: Date, user: String, note: String }],
});
