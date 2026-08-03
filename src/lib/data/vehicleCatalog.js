// Curated reference database of common car models with approximate real-world
// consumption figures (combined-cycle ballpark, l/100km for liquid fuels,
// kWh/100km for EVs). This is a static, offline dataset bundled with the app
// — not a live manufacturer API — so results stay available offline and the
// UI is upfront that values are indicative starting points the user can
// still edit. Hybrids are filed under "benzina" using their combined figure,
// since the app's fuel-type model doesn't have a separate hybrid category.

export const VEHICLE_CATALOG = [
  // Fiat
  { make: 'Fiat', model: 'Panda 1.0 Hybrid', fuelType: 'benzina', consumption: 5.2 },
  { make: 'Fiat', model: 'Panda GPL', fuelType: 'gpl', consumption: 8.8 },
  { make: 'Fiat', model: '500 1.0 Hybrid', fuelType: 'benzina', consumption: 4.7 },
  { make: 'Fiat', model: '500e', fuelType: 'elettrico', consumption: 14.5 },
  { make: 'Fiat', model: 'Tipo 1.5 Hybrid', fuelType: 'benzina', consumption: 6.0 },
  { make: 'Fiat', model: '500X 1.3 Diesel', fuelType: 'diesel', consumption: 5.4 },

  // Volkswagen
  { make: 'Volkswagen', model: 'Polo 1.0 TSI', fuelType: 'benzina', consumption: 5.4 },
  { make: 'Volkswagen', model: 'Golf 1.5 TSI', fuelType: 'benzina', consumption: 5.9 },
  { make: 'Volkswagen', model: 'Golf 2.0 TDI', fuelType: 'diesel', consumption: 4.9 },
  { make: 'Volkswagen', model: 'T-Roc 1.5 TSI', fuelType: 'benzina', consumption: 6.4 },
  { make: 'Volkswagen', model: 'Tiguan 2.0 TDI', fuelType: 'diesel', consumption: 5.8 },
  { make: 'Volkswagen', model: 'Passat 2.0 TDI', fuelType: 'diesel', consumption: 5.2 },
  { make: 'Volkswagen', model: 'ID.3', fuelType: 'elettrico', consumption: 15.4 },
  { make: 'Volkswagen', model: 'ID.4', fuelType: 'elettrico', consumption: 17.0 },

  // Renault
  { make: 'Renault', model: 'Clio 1.0 TCe', fuelType: 'benzina', consumption: 5.3 },
  { make: 'Renault', model: 'Captur 1.3 TCe', fuelType: 'benzina', consumption: 6.1 },
  { make: 'Renault', model: 'Megane 1.5 dCi', fuelType: 'diesel', consumption: 4.5 },
  { make: 'Renault', model: 'Austral 1.3 TCe', fuelType: 'benzina', consumption: 6.6 },
  { make: 'Renault', model: 'Zoe', fuelType: 'elettrico', consumption: 15.8 },
  { make: 'Renault', model: 'Megane E-Tech', fuelType: 'elettrico', consumption: 16.0 },

  // Peugeot
  { make: 'Peugeot', model: '208 1.2 PureTech', fuelType: 'benzina', consumption: 5.5 },
  { make: 'Peugeot', model: 'e-208', fuelType: 'elettrico', consumption: 16.5 },
  { make: 'Peugeot', model: '2008 1.2 PureTech', fuelType: 'benzina', consumption: 6.0 },
  { make: 'Peugeot', model: '308 1.5 BlueHDi', fuelType: 'diesel', consumption: 4.6 },
  { make: 'Peugeot', model: '3008 1.5 BlueHDi', fuelType: 'diesel', consumption: 5.3 },

  // Citroen
  { make: 'Citroën', model: 'C3 1.2 PureTech', fuelType: 'benzina', consumption: 5.6 },
  { make: 'Citroën', model: 'C4 1.5 BlueHDi', fuelType: 'diesel', consumption: 4.8 },
  { make: 'Citroën', model: 'ë-C4', fuelType: 'elettrico', consumption: 16.7 },

  // Toyota
  { make: 'Toyota', model: 'Yaris 1.5 Hybrid', fuelType: 'benzina', consumption: 3.8 },
  { make: 'Toyota', model: 'Yaris Cross Hybrid', fuelType: 'benzina', consumption: 4.1 },
  { make: 'Toyota', model: 'Corolla 1.8 Hybrid', fuelType: 'benzina', consumption: 4.3 },
  { make: 'Toyota', model: 'C-HR Hybrid', fuelType: 'benzina', consumption: 4.7 },
  { make: 'Toyota', model: 'RAV4 Hybrid', fuelType: 'benzina', consumption: 5.3 },
  { make: 'Toyota', model: 'Aygo X', fuelType: 'benzina', consumption: 5.0 },
  { make: 'Toyota', model: 'bZ4X', fuelType: 'elettrico', consumption: 16.8 },

  // Ford
  { make: 'Ford', model: 'Fiesta 1.0 EcoBoost', fuelType: 'benzina', consumption: 5.3 },
  { make: 'Ford', model: 'Focus 1.0 EcoBoost', fuelType: 'benzina', consumption: 5.8 },
  { make: 'Ford', model: 'Focus 1.5 EcoBlue', fuelType: 'diesel', consumption: 4.6 },
  { make: 'Ford', model: 'Puma 1.0 EcoBoost Hybrid', fuelType: 'benzina', consumption: 5.3 },
  { make: 'Ford', model: 'Kuga 2.0 EcoBlue', fuelType: 'diesel', consumption: 5.5 },

  // Opel
  { make: 'Opel', model: 'Corsa 1.2', fuelType: 'benzina', consumption: 5.4 },
  { make: 'Opel', model: 'Corsa-e', fuelType: 'elettrico', consumption: 16.4 },
  { make: 'Opel', model: 'Astra 1.5 Diesel', fuelType: 'diesel', consumption: 4.7 },
  { make: 'Opel', model: 'Mokka 1.2 Turbo', fuelType: 'benzina', consumption: 6.0 },
  { make: 'Opel', model: 'Grandland 1.5 Diesel', fuelType: 'diesel', consumption: 5.3 },

  // BMW
  { make: 'BMW', model: 'Serie 1 118i', fuelType: 'benzina', consumption: 6.3 },
  { make: 'BMW', model: 'Serie 1 118d', fuelType: 'diesel', consumption: 5.0 },
  { make: 'BMW', model: 'Serie 3 320d', fuelType: 'diesel', consumption: 5.2 },
  { make: 'BMW', model: 'X1 sDrive18i', fuelType: 'benzina', consumption: 6.7 },
  { make: 'BMW', model: 'X1 xDrive18d', fuelType: 'diesel', consumption: 5.6 },
  { make: 'BMW', model: 'i3', fuelType: 'elettrico', consumption: 14.5 },
  { make: 'BMW', model: 'iX1', fuelType: 'elettrico', consumption: 17.8 },

  // Mercedes-Benz
  { make: 'Mercedes-Benz', model: 'Classe A 180', fuelType: 'benzina', consumption: 6.4 },
  { make: 'Mercedes-Benz', model: 'Classe A 200d', fuelType: 'diesel', consumption: 5.1 },
  { make: 'Mercedes-Benz', model: 'GLA 200', fuelType: 'benzina', consumption: 6.9 },
  { make: 'Mercedes-Benz', model: 'Classe C 220d', fuelType: 'diesel', consumption: 5.4 },
  { make: 'Mercedes-Benz', model: 'EQA', fuelType: 'elettrico', consumption: 17.7 },

  // Audi
  { make: 'Audi', model: 'A1 25 TFSI', fuelType: 'benzina', consumption: 5.6 },
  { make: 'Audi', model: 'A3 30 TFSI', fuelType: 'benzina', consumption: 6.0 },
  { make: 'Audi', model: 'A3 35 TDI', fuelType: 'diesel', consumption: 4.8 },
  { make: 'Audi', model: 'Q3 35 TDI', fuelType: 'diesel', consumption: 5.6 },
  { make: 'Audi', model: 'A4 Avant 35 TDI', fuelType: 'diesel', consumption: 5.3 },
  { make: 'Audi', model: 'Q4 e-tron', fuelType: 'elettrico', consumption: 18.1 },

  // Skoda
  { make: 'Skoda', model: 'Fabia 1.0 TSI', fuelType: 'benzina', consumption: 5.3 },
  { make: 'Skoda', model: 'Scala 1.0 TSI', fuelType: 'benzina', consumption: 5.6 },
  { make: 'Skoda', model: 'Octavia 2.0 TDI', fuelType: 'diesel', consumption: 4.7 },
  { make: 'Skoda', model: 'Kamiq 1.0 TSI', fuelType: 'benzina', consumption: 5.8 },
  { make: 'Skoda', model: 'Enyaq iV', fuelType: 'elettrico', consumption: 17.2 },

  // Seat / Cupra
  { make: 'Seat', model: 'Ibiza 1.0 TSI', fuelType: 'benzina', consumption: 5.4 },
  { make: 'Seat', model: 'Leon 1.5 TSI', fuelType: 'benzina', consumption: 6.0 },
  { make: 'Seat', model: 'Arona 1.0 TSI', fuelType: 'benzina', consumption: 5.7 },
  { make: 'Cupra', model: 'Born', fuelType: 'elettrico', consumption: 16.0 },

  // Hyundai
  { make: 'Hyundai', model: 'i10 1.2', fuelType: 'benzina', consumption: 5.0 },
  { make: 'Hyundai', model: 'i20 1.2', fuelType: 'benzina', consumption: 5.5 },
  { make: 'Hyundai', model: 'Tucson 1.6 CRDi', fuelType: 'diesel', consumption: 5.5 },
  { make: 'Hyundai', model: 'Kona Electric', fuelType: 'elettrico', consumption: 14.7 },
  { make: 'Hyundai', model: 'Ioniq 5', fuelType: 'elettrico', consumption: 17.7 },

  // Kia
  { make: 'Kia', model: 'Picanto 1.0', fuelType: 'benzina', consumption: 5.0 },
  { make: 'Kia', model: 'Ceed 1.0 T-GDi', fuelType: 'benzina', consumption: 5.8 },
  { make: 'Kia', model: 'Sportage 1.6 CRDi', fuelType: 'diesel', consumption: 5.6 },
  { make: 'Kia', model: 'Niro EV', fuelType: 'elettrico', consumption: 15.5 },
  { make: 'Kia', model: 'EV6', fuelType: 'elettrico', consumption: 17.2 },

  // Dacia
  { make: 'Dacia', model: 'Sandero 1.0 TCe', fuelType: 'benzina', consumption: 5.3 },
  { make: 'Dacia', model: 'Sandero Stepway GPL', fuelType: 'gpl', consumption: 8.6 },
  { make: 'Dacia', model: 'Duster 1.5 Blue dCi', fuelType: 'diesel', consumption: 5.3 },
  { make: 'Dacia', model: 'Duster GPL', fuelType: 'gpl', consumption: 9.9 },
  { make: 'Dacia', model: 'Spring Electric', fuelType: 'elettrico', consumption: 13.9 },

  // Nissan
  { make: 'Nissan', model: 'Micra 1.0', fuelType: 'benzina', consumption: 5.5 },
  { make: 'Nissan', model: 'Qashqai 1.3 DIG-T', fuelType: 'benzina', consumption: 6.3 },
  { make: 'Nissan', model: 'Juke 1.0 DIG-T', fuelType: 'benzina', consumption: 5.9 },
  { make: 'Nissan', model: 'Leaf', fuelType: 'elettrico', consumption: 17.1 },
  { make: 'Nissan', model: 'Ariya', fuelType: 'elettrico', consumption: 18.0 },

  // Suzuki
  { make: 'Suzuki', model: 'Swift 1.2 Hybrid', fuelType: 'benzina', consumption: 4.6 },
  { make: 'Suzuki', model: 'Vitara 1.4 Hybrid', fuelType: 'benzina', consumption: 5.6 },
  { make: 'Suzuki', model: 'Ignis 1.2 Hybrid', fuelType: 'benzina', consumption: 4.9 },

  // Mazda
  { make: 'Mazda', model: 'Mazda2 1.5 Skyactiv-G', fuelType: 'benzina', consumption: 5.4 },
  { make: 'Mazda', model: 'CX-30 2.0 Skyactiv-G', fuelType: 'benzina', consumption: 6.2 },
  { make: 'Mazda', model: 'MX-30', fuelType: 'elettrico', consumption: 18.5 },

  // Honda
  { make: 'Honda', model: 'Jazz 1.5 Hybrid', fuelType: 'benzina', consumption: 4.5 },
  { make: 'Honda', model: 'HR-V 1.5 Hybrid', fuelType: 'benzina', consumption: 5.0 },
  { make: 'Honda', model: 'Civic 2.0 Hybrid', fuelType: 'benzina', consumption: 4.9 },

  // Volvo
  { make: 'Volvo', model: 'XC40 B3', fuelType: 'benzina', consumption: 6.5 },
  { make: 'Volvo', model: 'XC40 B4 Diesel', fuelType: 'diesel', consumption: 5.6 },
  { make: 'Volvo', model: 'XC40 Recharge', fuelType: 'elettrico', consumption: 19.0 },
  { make: 'Volvo', model: 'C40 Recharge', fuelType: 'elettrico', consumption: 18.5 },

  // Tesla
  { make: 'Tesla', model: 'Model 3', fuelType: 'elettrico', consumption: 14.9 },
  { make: 'Tesla', model: 'Model Y', fuelType: 'elettrico', consumption: 16.9 },

  // Smart
  { make: 'Smart', model: 'fortwo EQ', fuelType: 'elettrico', consumption: 15.4 },

  // Jeep
  { make: 'Jeep', model: 'Renegade 1.0 T3', fuelType: 'benzina', consumption: 6.4 },
  { make: 'Jeep', model: 'Compass 1.6 Multijet', fuelType: 'diesel', consumption: 5.6 },
  { make: 'Jeep', model: 'Avenger Electric', fuelType: 'elettrico', consumption: 16.4 },

  // Mini
  { make: 'Mini', model: 'Cooper', fuelType: 'benzina', consumption: 5.8 },
  { make: 'Mini', model: 'Cooper SE', fuelType: 'elettrico', consumption: 16.5 },

  // Alfa Romeo
  { make: 'Alfa Romeo', model: 'Giulietta 1.6 JTDm', fuelType: 'diesel', consumption: 4.6 },
  { make: 'Alfa Romeo', model: 'Stelvio 2.2 Diesel', fuelType: 'diesel', consumption: 5.9 },

  // Lancia
  { make: 'Lancia', model: 'Ypsilon 1.0 Hybrid', fuelType: 'benzina', consumption: 4.9 },
  { make: 'Lancia', model: 'Ypsilon GPL', fuelType: 'gpl', consumption: 8.5 },
];

/** Simple case-insensitive substring search across make + model. */
export function searchVehicleCatalog(query, limit = 8) {
  const trimmed = query?.trim().toLowerCase();
  if (!trimmed || trimmed.length < 2) return [];
  return VEHICLE_CATALOG.filter((v) => `${v.make} ${v.model}`.toLowerCase().includes(trimmed)).slice(0, limit);
}
