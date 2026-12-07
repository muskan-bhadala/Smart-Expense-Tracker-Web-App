const RULES = [
  { keywords: ["uber", "ola", "metro", "bus", "petrol", "fuel"], category: "Transport" },
  { keywords: ["zomato", "swiggy", "cafe", "restaurant", "food", "pizza"], category: "Food" },
  { keywords: ["amazon", "flipkart", "shopping", "myntra"], category: "Shopping" },
  { keywords: ["rent", "maintenance"], category: "Housing" },
  { keywords: ["electricity", "water bill", "internet", "recharge"], category: "Utilities" },
  { keywords: ["doctor", "medicine", "pharmacy", "hospital"], category: "Health" },
  { keywords: ["salary", "stipend", "freelance"], category: "Salary" }
];

function suggestCategory(description, type = "EXPENSE") {
  const value = String(description || "").toLowerCase();
  for (const rule of RULES) {
    if (rule.keywords.some(word => value.includes(word))) return rule.category;
  }
  return type === "INCOME" ? "Other Income" : "Other";
}
module.exports = { suggestCategory };
