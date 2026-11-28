(function () {
  if (typeof loadAllFoods !== "function") return;
  const original = loadAllFoods;

  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch (err) { return fallback; }
  }

  loadAllFoods = async function (...args) {
    const foods = await original.apply(this, args);
    const consumed = read("demoConsumed", []).map(String);
    const donations = read("demoDonations", []).filter(d => d.status !== "Cancelled");

    const donatedIds = [];
    const donatedNames = [];
    donations.forEach(d => {
      const id = d.foodId ?? d.food_id ?? d.itemId ?? d.sourceId;
      if (id !== undefined && id !== null) donatedIds.push(String(id));
      else {
        const name = d.name ?? d.foodName ?? d.food_name ?? d.food;
        if (name) donatedNames.push(String(name).trim().toLowerCase());
      }
    });

    return (foods || []).filter(f =>
      !consumed.includes(String(f.id)) &&
      !donatedIds.includes(String(f.id)) &&
      !donatedNames.includes(String(f.name || "").trim().toLowerCase())
    );
  };
})();