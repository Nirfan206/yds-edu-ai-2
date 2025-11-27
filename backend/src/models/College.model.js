const mongoose = require("mongoose");

/* =====================================================================
   📌 COLLEGE SCHEMA (Enterprise Grade)
   ===================================================================== */
const collegeSchema = new mongoose.Schema(
  {
    /* Basic Info */
    name: {
      type: String,
      required: [true, "College name is required"],
      trim: true,
    },

    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      unique: true,
    },

    slug: {
      type: String,
      unique: true,
      index: true,
    },

    /* Address */
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: "India" },
    },

    /* Contact */
    contact: {
      email: {
        type: String,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
      website: {
        type: String,
      },
    },

    /* Manager / Owner */
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    /* Academic settings */
    settings: {
      academicYear: String,
      semesters: {
        type: [Number],
        default: [1, 2],
      },
      branches: {
        type: [String],
        default: [],
      },
      years: {
        type: [Number],
        default: [1, 2, 3, 4],
      },
      allowStudentAutoRegister: { type: Boolean, default: true },
    },

    /* Status */
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    /* Subscription system */
    subscription: {
      plan: {
        type: String,
        enum: ["free", "basic", "premium"],
        default: "free",
      },
      expiresAt: {
        type: Date,
      },
      features: {
        type: [String],
        default: [],
      },
      autoRenew: { type: Boolean, default: false },
      createdAt: { type: Date, default: Date.now },
    },

    /* Logo / Branding */
    branding: {
      logoUrl: String,
      primaryColor: { type: String, default: "#4F46E5" },
      secondaryColor: { type: String, default: "#1F2937" },
    },
  },
  {
    timestamps: true,
  }
);

/* =====================================================================
   🔄 AUTO-GENERATE SLUG FROM NAME + CODE
   ===================================================================== */
collegeSchema.pre("save", function (next) {
  if (this.isModified("name") || this.isModified("code")) {
    this.slug =
      this.name.replace(/\s+/g, "-").toLowerCase() +
      "-" +
      this.code.toLowerCase();
  }
  next();
});

/* =====================================================================
   🚦 INDEX OPTIMIZATION
   ===================================================================== */
collegeSchema.index({ code: 1 }, { unique: true });
collegeSchema.index({ slug: 1 });
collegeSchema.index({ managerId: 1 });
collegeSchema.index({ isActive: 1 });
collegeSchema.index({ "subscription.plan": 1 });
collegeSchema.index({ createdAt: -1 });

/* =====================================================================
   🔍 VIRTUAL: EXPIRED SUBSCRIPTION CHECK
   ===================================================================== */
collegeSchema.virtual("isSubscriptionActive").get(function () {
  if (!this.subscription.expiresAt) return false;
  return this.subscription.expiresAt > new Date();
});

module.exports = mongoose.model("College", collegeSchema);
