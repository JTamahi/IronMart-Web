export const STORE = {
  name: "IronMart — пункт самовывоза",
  address: "г. Алматы, ул. Сатпаева, 22А",
  hours: "Пн–Сб, 09:00–19:00",
  phone: "+7 700 000 00 00",
  position: [43.2357, 76.9286] as [number, number],
};

export const DEFAULT_CENTER: [number, number] = [43.2389, 76.8897];

// 2 500 ₸ в минорных единицах (должно совпадать с сервером)
export const DELIVERY_FEE_MINOR = 250000;