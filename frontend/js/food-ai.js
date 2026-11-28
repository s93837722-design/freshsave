// [keywords, category, emoji, shelfLifeDays, storage, unit, defaultQty]
const FOOD_KNOWLEDGE = [
  ["ice cream,frozen,nuggets,fries", "Frozen food", "🧊", 90, "Freezer", "pack", 1],
  ["dairy milk,dairymilk,chocolate,cadbury,kitkat,kit kat,snickers,5 star,perk,munch", "Packaged food", "🍫", 240, "Pantry", "pcs", 1],
  ["biscuit,cookie,oreo,parle,good day", "Packaged food", "🍪", 120, "Pantry", "pack", 1],
  ["chips,lays,kurkure,namkeen,bhujia", "Packaged food", "🥔", 90, "Pantry", "pack", 1],
  ["maggi,noodles,pasta,macaroni", "Packaged food", "🍜", 270, "Pantry", "pack", 1],
  ["juice,soda,cola,pepsi,coke,sprite", "Packaged food", "🧃", 180, "Pantry", "pcs", 1],
  ["jam,ketchup,sauce,pickle,honey", "Packaged food", "🍯", 365, "Pantry", "pcs", 1],
  ["watermelon,melon,papaya,pineapple", "Fruits", "🍉", 5, "Refrigerator", "pcs", 1],
  ["cucumber,capsicum,brinjal,eggplant,okra,bhindi,beans,peas", "Vegetables", "🥒", 7, "Refrigerator", "kg", 1],
  ["milk", "Dairy", "🥛", 5, "Refrigerator", "L", 1],
  ["curd,yogurt,yoghurt,dahi,lassi", "Dairy", "🥣", 7, "Refrigerator", "g", 500],
  ["paneer,tofu", "Dairy", "🧀", 7, "Refrigerator", "g", 200],
  ["cheese", "Dairy", "🧀", 30, "Refrigerator", "g", 200],
  ["butter,ghee", "Dairy", "🧈", 90, "Refrigerator", "g", 200],
  ["egg", "Dairy", "🥚", 21, "Refrigerator", "pcs", 6],
  ["bread,pav,bun,toast,roti", "Bakery", "🍞", 5, "Kitchen shelf", "pack", 1],
  ["cake,pastry,muffin,donut", "Bakery", "🍰", 4, "Refrigerator", "pcs", 1],
  ["apple", "Fruits", "🍎", 14, "Refrigerator", "pcs", 6],
  ["banana", "Fruits", "🍌", 5, "Kitchen shelf", "pcs", 6],
  ["mango", "Fruits", "🥭", 6, "Kitchen shelf", "pcs", 4],
  ["orange,mosambi,lemon,lime", "Fruits", "🍊", 14, "Refrigerator", "pcs", 6],
  ["grape", "Fruits", "🍇", 7, "Refrigerator", "g", 500],
  ["strawberry,berry", "Fruits", "🍓", 4, "Refrigerator", "g", 250],
  ["tomato", "Vegetables", "🍅", 7, "Refrigerator", "kg", 1],
  ["potato", "Vegetables", "🥔", 30, "Pantry", "kg", 2],
  ["onion", "Vegetables", "🧅", 30, "Pantry", "kg", 2],
  ["garlic,ginger", "Vegetables", "🧄", 30, "Pantry", "g", 250],
  ["carrot", "Vegetables", "🥕", 14, "Refrigerator", "kg", 1],
  ["spinach,palak,lettuce,coriander,mint,methi,cabbage", "Vegetables", "🥬", 5, "Refrigerator", "pcs", 1],
  ["broccoli,cauliflower", "Vegetables", "🥦", 6, "Refrigerator", "pcs", 1],
  ["chicken", "Meat", "🍗", 3, "Refrigerator", "g", 500],
  ["mutton,lamb,beef,pork,meat", "Meat", "🥩", 3, "Refrigerator", "g", 500],
  ["fish,prawn,shrimp,crab", "Seafood", "🐟", 2, "Refrigerator", "g", 500],
  ["rice,basmati", "Grains", "🍚", 365, "Pantry", "kg", 5],
  ["wheat,atta,flour,maida,rava,suji,oats", "Grains", "🌾", 180, "Pantry", "kg", 5],
  ["dal,lentil,rajma,chana,moong", "Grains", "🫘", 365, "Pantry", "kg", 1],
  ["sugar,salt,oil", "Other", "🧂", 365, "Pantry", "kg", 1]
];

function detectFood(name) {
  const text = (name || "").toLowerCase().trim();
  if (text.length < 2) return null;
  for (const [keys, category, emoji, shelf, storage, unit, qty] of FOOD_KNOWLEDGE) {
    if (keys.split(",").some(k => text.includes(k))) {
      return { category, emoji, shelf, storage, unit, qty };
    }
  }
  return null;
}

function toLocalISO(d) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function addDaysTo(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return toLocalISO(d);
}