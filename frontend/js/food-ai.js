// [keywords, category, emoji, shelfLifeDays, storage, unit, defaultQty]
// Order matters: the first row whose keyword appears in the name wins.
const E = {
  frz: "\uD83E\uDDCA", choc: "\uD83C\uDF6B", cookie: "\uD83C\uDF6A", potato: "\uD83E\uDD54",
  noodle: "\uD83C\uDF5C", juice: "\uD83E\uDDC3", honey: "\uD83C\uDF6F", wmelon: "\uD83C\uDF49",
  cucumber: "\uD83E\uDD52", milk: "\uD83E\uDD5B", bowl: "\uD83E\uDD63", cheese: "\uD83E\uDDC0",
  butter: "\uD83E\uDDC8", egg: "\uD83E\uDD5A", bread: "\uD83C\uDF5E", cake: "\uD83C\uDF70",
  apple: "\uD83C\uDF4E", banana: "\uD83C\uDF4C", mango: "\uD83E\uDD6D", orange: "\uD83C\uDF4A",
  grape: "\uD83C\uDF47", straw: "\uD83C\uDF53", tomato: "\uD83C\uDF45", onion: "\uD83E\uDDC5",
  garlic: "\uD83E\uDDC4", carrot: "\uD83E\uDD55", leafy: "\uD83E\uDD6C", broc: "\uD83E\uDD66",
  chicken: "\uD83C\uDF57", meat: "\uD83E\uDD69", fish: "\uD83D\uDC1F", rice: "\uD83C\uDF5A",
  wheat: "\uD83C\uDF3E", beans: "\uD83E\uDED8", salt: "\uD83E\uDDC2", peach: "\uD83C\uDF51",
  pear: "\uD83C\uDF50", kiwi: "\uD83E\uDD5D", pine: "\uD83C\uDF4D", coconut: "\uD83E\uDD65",
  lemon: "\uD83C\uDF4B", corn: "\uD83C\uDF3D", pepper: "\uD83E\uDED1", mushroom: "\uD83C\uDF44",
  nuts: "\uD83E\uDD5C", eggplant: "\uD83C\uDF46", sweetpotato: "\uD83C\uDF60", pizza: "\uD83C\uDF55",
  tea: "\uD83C\uDF75", popcorn: "\uD83C\uDF7F", plate: "\uD83C\uDF7D\uFE0F", chilli: "\uD83C\uDF36\uFE0F"
};

const FOOD_KNOWLEDGE = [
  // Exact-icon rows (checked first)
  ["pomegranate,anar", "Fruits", "\uD83C\uDF4E", 7, "Refrigerator", "pcs", 4],
  ["avocado", "Fruits", "\uD83E\uDD51", 5, "Refrigerator", "pcs", 2],
  ["kiwi", "Fruits", "\uD83E\uDD5D", 7, "Refrigerator", "pcs", 4],
  ["guava,amrud", "Fruits", "\uD83C\uDF4F", 5, "Refrigerator", "pcs", 4],
  ["cherry", "Fruits", "\uD83C\uDF52", 5, "Refrigerator", "g", 250],
  ["pear", "Fruits", "\uD83C\uDF50", 7, "Refrigerator", "pcs", 4],
  ["peach,plum,apricot,nectarine", "Fruits", "\uD83C\uDF51", 5, "Refrigerator", "pcs", 4],
  ["lychee,litchi,fig,anjeer,chikoo,sapota", "Fruits", "\uD83C\uDF51", 5, "Refrigerator", "pcs", 6],
  ["blueberry", "Fruits", "\uD83E\uDED0", 5, "Refrigerator", "g", 125],
  ["lemon,lime,nimbu", "Fruits", "\uD83C\uDF4B", 14, "Refrigerator", "pcs", 6],
  ["pineapple", "Fruits", "\uD83C\uDF4D", 5, "Refrigerator", "pcs", 1],
  ["watermelon", "Fruits", "\uD83C\uDF49", 5, "Refrigerator", "pcs", 1],
  ["green chilli,chilli,chili,mirchi", "Vegetables", "\uD83C\uDF36\uFE0F", 7, "Refrigerator", "g", 100],
  ["capsicum,bell pepper,green pepper", "Vegetables", "\uD83E\uDED1", 7, "Refrigerator", "kg", 1],
  ["cucumber,zucchini", "Vegetables", "\uD83E\uDD52", 7, "Refrigerator", "kg", 1],
  ["beans,peas,matar,okra,bhindi,lady finger,ladyfinger", "Vegetables", "\uD83E\uDED8", 5, "Refrigerator", "kg", 1],
  ["beetroot,beet,radish,mooli,turnip", "Vegetables", "\uD83E\uDD55", 14, "Refrigerator", "kg", 1],
  ["pumpkin,kaddu", "Vegetables", "\uD83C\uDF83", 14, "Kitchen shelf", "kg", 1],
  // Ready food and leftovers
  ["leftover,cooked,biryani,pizza,burger,sandwich,sabzi,soup", "Other", E.pizza, 2, "Refrigerator", "pcs", 1],
  // Frozen
  ["ice cream,frozen,nuggets,fries,kulfi,popsicle", "Frozen food", E.frz, 90, "Freezer", "pack", 1],
  // Items that contain a fruit/veg/dairy word but are something else
  ["coconut,nariyal", "Fruits", E.coconut, 14, "Kitchen shelf", "pcs", 1],
  ["peanut butter,jam,ketchup,sauce,pickle,honey,achar,chutney,mayonnaise,spread,vinegar", "Packaged food", E.honey, 365, "Pantry", "pcs", 1],
  ["chips,lays,kurkure,namkeen,bhujia,popcorn,cornflakes,cereal,muesli,crackers,mixture,papad,makhana,wafer", "Packaged food", E.popcorn, 90, "Pantry", "pack", 1],
  ["dairy milk,dairymilk,chocolate,cadbury,kitkat,kit kat,snickers,5 star,perk,munch,candy,toffee", "Packaged food", E.choc, 240, "Pantry", "pcs", 1],
  ["biscuit,cookie,oreo,parle,good day,rusk", "Packaged food", E.cookie, 120, "Pantry", "pack", 1],
  ["maggi,noodles,pasta,macaroni,spaghetti,vermicelli,sevai", "Packaged food", E.noodle, 270, "Pantry", "pack", 1],
  ["juice,soda,cola,pepsi,coke,sprite,fanta,thums up,energy drink,squash,sharbat,cold drink,mineral water", "Packaged food", E.juice, 180, "Pantry", "pcs", 1],
  ["chai,coffee,green tea,tea bag,tea powder", "Packaged food", E.tea, 365, "Pantry", "pack", 1],
  ["masala,turmeric,haldi,cumin,jeera,chilli powder,coriander powder,black pepper,cardamom,elaichi,cinnamon,dalchini,clove,spice,mustard seed,hing", "Other", E.salt, 365, "Pantry", "g", 100],
  ["almond,cashew,walnut,peanut,pistachio,raisin,dry fruit,dates,kismis,badam,kaju", "Packaged food", E.nuts, 180, "Pantry", "g", 250],
  // Dairy
  ["buttermilk,chaas,curd,yogurt,yoghurt,dahi,lassi", "Dairy", E.bowl, 7, "Refrigerator", "g", 500],
  ["milk,doodh,cream,khoya,mawa", "Dairy", E.milk, 5, "Refrigerator", "L", 1],
  ["paneer,tofu", "Dairy", E.cheese, 7, "Refrigerator", "g", 200],
  ["cheese", "Dairy", E.cheese, 30, "Refrigerator", "g", 200],
  ["butter,ghee", "Dairy", E.butter, 90, "Refrigerator", "g", 200],
  // Bakery (before egg, so "eggless cake" is a cake)
  ["bread,pav,buns,toast,roti,chapati,naan,paratha,kulcha,croissant,bagel", "Bakery", E.bread, 5, "Kitchen shelf", "pack", 1],
  ["cake,pastry,muffin,donut,doughnut,brownie,cupcake", "Bakery", E.cake, 4, "Refrigerator", "pcs", 1],
  // Eggplant before egg
  ["brinjal,eggplant,baingan,aubergine", "Vegetables", E.eggplant, 7, "Refrigerator", "kg", 1],
  ["egg", "Dairy", E.egg, 21, "Refrigerator", "pcs", 6],
  // Vegetables whose names contain a fruit word
  ["raw banana,raw mango,kachi keri,raw papaya", "Vegetables", E.banana, 7, "Kitchen shelf", "kg", 1],
  ["sweet potato,shakarkandi", "Vegetables", E.sweetpotato, 14, "Kitchen shelf", "kg", 1],
  // Fruits
  ["pineapple,watermelon,muskmelon,melon,papaya,jackfruit,custard apple,sitaphal", "Fruits", E.wmelon, 5, "Refrigerator", "pcs", 1],
  ["mango,aam", "Fruits", E.mango, 6, "Kitchen shelf", "pcs", 4],
  ["banana,kela,plantain", "Fruits", E.banana, 5, "Kitchen shelf", "pcs", 6],
  ["orange,mosambi,sweet lime,tangerine,kinnow,grapefruit,lemon,lime,nimbu", "Fruits", E.orange, 14, "Refrigerator", "pcs", 6],
  ["grape,angoor", "Fruits", E.grape, 7, "Refrigerator", "g", 500],
  ["strawberry,blueberry,raspberry,blackberry,cranberry,mulberry,gooseberry,amla,jamun,berry", "Fruits", E.straw, 4, "Refrigerator", "g", 250],
  ["peach,plum,apricot,nectarine,cherry,pear,litchi,lychee,fig,anjeer", "Fruits", E.peach, 5, "Refrigerator", "pcs", 4],
  ["pomegranate,anar,guava,amrud,kiwi,dragon fruit,sapota,chikoo,persimmon,passion fruit,avocado", "Fruits", E.kiwi, 7, "Refrigerator", "pcs", 4],
  ["apple,seb", "Fruits", E.apple, 14, "Refrigerator", "pcs", 6],
  // Meat and seafood
  ["chicken", "Meat", E.chicken, 3, "Refrigerator", "g", 500],
  ["mutton,lamb,beef,pork,meat,bacon,sausage,salami,keema", "Meat", E.meat, 3, "Refrigerator", "g", 500],
  ["fish,prawn,shrimp,crab,salmon,tuna,lobster,squid,pomfret,rohu,hilsa,sardine,mackerel,seafood", "Seafood", E.fish, 2, "Refrigerator", "g", 500],
  // Grains and pulses (before vegetables, so "chickpeas" and "corn flour" are grains)
  ["rice,basmati,poha", "Grains", E.rice, 365, "Pantry", "kg", 5],
  ["wheat,atta,flour,maida,rava,suji,semolina,oats,dalia,besan,quinoa,barley,millet,ragi,jowar,bajra", "Grains", E.wheat, 180, "Pantry", "kg", 5],
  ["dal,lentil,rajma,chana,chickpea,moong,toor,urad,masoor,kabuli,kidney bean,black bean,soybean,soya,white bean", "Grains", E.beans, 365, "Pantry", "kg", 1],
  // Vegetables
  ["cucumber,capsicum,bell pepper,green pepper,okra,bhindi,lady finger,ladyfinger,beans,peas,matar,gawar,zucchini,karela,bitter gourd,turai,ridge gourd,green chilli,chilli,chili,mirchi,asparagus", "Vegetables", E.cucumber, 7, "Refrigerator", "kg", 1],
  ["spinach,palak,lettuce,coriander,dhania,cilantro,mint,pudina,methi,fenugreek,cabbage,patta gobi,kale,bok choy,curry leaf,curry leaves,kadi patta,dill,suva,sarson,saag,spring onion,green onion,basil,parsley,chaulai,celery,leek", "Vegetables", E.leafy, 5, "Refrigerator", "pcs", 1],
  ["broccoli,cauliflower,gobi,brussels", "Vegetables", E.broc, 6, "Refrigerator", "pcs", 1],
  ["tomato,tamatar", "Vegetables", E.tomato, 7, "Refrigerator", "kg", 1],
  ["potato,aloo,onion,pyaz,shallot", "Vegetables", E.potato, 30, "Pantry", "kg", 2],
  ["garlic,lehsun,ginger,adrak", "Vegetables", E.garlic, 30, "Pantry", "g", 250],
  ["carrot,gajar,beetroot,beet,radish,mooli,turnip,yam,suran,arbi,colocasia", "Vegetables", E.carrot, 14, "Refrigerator", "kg", 1],
  ["pumpkin,kaddu,lauki,bottle gourd,gourd,tinda,parwal,drumstick", "Vegetables", E.cucumber, 14, "Kitchen shelf", "kg", 1],
  ["mushroom", "Vegetables", E.mushroom, 4, "Refrigerator", "g", 200],
  ["sweet corn,corn,bhutta", "Vegetables", E.corn, 4, "Kitchen shelf", "pcs", 2],
  // Basics (last: "oil" would also match "boiled")
  ["sugar,salt,jaggery,gud,oil", "Other", E.salt, 365, "Pantry", "kg", 1]
];

// If no keyword matches, try general word rules, then fall back to null
const FOOD_RULES = [
  [/juice|drink|soda|shake|squash/, "Packaged food", E.juice, 180, "Pantry", "pcs", 1],
  [/fruit/, "Fruits", E.apple, 7, "Refrigerator", "pcs", 4],
  [/veg|sabzi|saag|patta|leaf|leaves|greens|sprout/, "Vegetables", E.leafy, 5, "Refrigerator", "pcs", 1],
  [/powder|masala|spice|seed/, "Other", E.salt, 365, "Pantry", "g", 100],
  [/sweet|snack|bar$|packet|pack$/, "Packaged food", E.cookie, 120, "Pantry", "pack", 1]
];

function detectFood(name) {
  const text = (name || "").toLowerCase().trim();
  if (text.length < 2) return null;
  for (const [keys, category, emoji, shelf, storage, unit, qty] of FOOD_KNOWLEDGE) {
    if (keys.split(",").some(k => text.includes(k))) {
      return { category, emoji, shelf, storage, unit, qty };
    }
  }
  for (const [re, category, emoji, shelf, storage, unit, qty] of FOOD_RULES) {
    if (re.test(text)) {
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