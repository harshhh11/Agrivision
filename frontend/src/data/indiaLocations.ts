export const INDIA_LOCATIONS: Record<string, Record<string, string[]>> = {
  Maharashtra: {
    Kolhapur: ["Karveer", "Shirol", "Hatkanangale", "Kagal", "Panhala", "Gadhinglaj", "Radhanagari", "Shahuwadi", "Bhudargad", "Chandgad", "Ajara", "Gaganbawada"],
    Sangli: ["Miraj", "Walwa", "Palus", "Tasgaon", "Khanapur (Vita)", "Shirala", "Kadegaon", "Atpadi", "Kavathe Mahankal", "Jat"],
    Satara: ["Karad", "Phaltan", "Satara", "Koregaon", "Wai", "Patan", "Khatav", "Man", "Khandala", "Jaoli", "Mahabaleshwar"],
    Pune: ["Baramati", "Indapur", "Shirur", "Daund", "Junnar", "Ambegaon", "Khed", "Haveli", "Purandar", "Maval", "Mulshi", "Bhor", "Velhe"],
    Solapur: ["Pandharpur", "Malshiras", "Barshi", "Madha", "Akkalkot", "Mohol", "Karmala", "Mangalwedha", "Sangola", "Solapur North", "Solapur South"],
    Ahmednagar: ["Rahata", "Shrirampur", "Kopargaon", "Sangamner", "Nevasa", "Rahuri", "Shrigonda", "Karjat", "Parner", "Nagar", "Shevgaon", "Pathardi"],
    Nashik: ["Niphad", "Sinnar", "Dindori", "Malegaon", "Nashik", "Igatpuri", "Yeola", "Baglan", "Chandwad"],
    Latur: ["Latur", "Ausa", "Udgir", "Ahmadpur", "Nilanga", "Chakur", "Renapur"],
    Osmanabad: ["Osmanabad", "Tuljapur", "Omerga", "Kalamb", "Bhum", "Paranda", "Lohara"],
    Beed: ["Beed", "Georai", "Majalgaon", "Ambajogai", "Parli", "Kaij", "Ashti"],
  },
  "Uttar Pradesh": {
    Muzaffarnagar: ["Muzaffarnagar", "Budhana", "Jansath", "Khatauli"],
    Shamli: ["Shamli", "Kairana", "Un"],
    Meerut: ["Meerut", "Mawana", "Sardhana"],
    Bijnor: ["Bijnor", "Chandpur", "Dhampur", "Nagina", "Najibabad"],
    "Lakhimpur Kheri": ["Lakhimpur", "Gola Gokarannath", "Mohammadi", "Nighasan", "Palia"],
    Sitapur: ["Sitapur", "Biswan", "Laharpur", "Mahmudabad", "Misrikh"],
    Saharanpur: ["Saharanpur", "Deoband", "Nakur", "Behat", "Rampur Maniharan"],
  },
  Karnataka: {
    Belagavi: ["Belagavi", "Athani", "Chikodi", "Gokak", "Hukkeri", "Raibag", "Ramdurg", "Saundatti", "Bailhongal", "Khanapur"],
    Bagalkot: ["Bagalkot", "Jamkhandi", "Mudhol", "Bilagi", "Badami", "Hungund"],
    Mandya: ["Mandya", "Maddur", "Malavalli", "Pandavapura", "Srirangapatna", "Nagamangala", "Krishnarajpet"],
    Vijayapura: ["Vijayapura", "Indi", "Muddebihal", "Sindagi", "Basavana Bagewadi"],
    Kalaburagi: ["Kalaburagi", "Aland", "Chincholi", "Chittapur", "Sedam", "Jevargi"],
  },
  "Tamil Nadu": {
    Erode: ["Erode", "Gobichettipalayam", "Bhavani", "Sathyamangalam", "Perundurai"],
    Villupuram: ["Villupuram", "Tindivanam", "Gingee", "Vanur", "Vikravandi"],
    Cuddalore: ["Cuddalore", "Chidambaram", "Panruti", "Vriddhachalam", "Kurinjipadi"],
    Thanjavur: ["Thanjavur", "Kumbakonam", "Pattukkottai", "Papanasam", "Orathanadu"],
    Tiruchirappalli: ["Tiruchirappalli", "Lalgudi", "Manapparai", "Musiri", "Srirangam"],
  },
  Gujarat: {
    Surat: ["Bardoli", "Kamrej", "Mahuva", "Mandvi", "Olpad", "Palsana"],
    Navsari: ["Navsari", "Gandevi", "Chikhli", "Jalalpore", "Vansda"],
    Bharuch: ["Bharuch", "Ankleshwar", "Jambusar", "Jhagadia", "Valia"],
    Tapi: ["Vyara", "Songadh", "Valod", "Nizar", "Uchchhal"],
  },
  Punjab: {
    Jalandhar: ["Jalandhar I", "Jalandhar II", "Nakodar", "Phillaur", "Shahkot"],
    Gurdaspur: ["Gurdaspur", "Batala", "Dera Baba Nanak", "Dinanagar"],
    Hoshiarpur: ["Hoshiarpur", "Dasuya", "Garhshankar", "Mukerian"],
    Ludhiana: ["Ludhiana East", "Ludhiana West", "Jagraon", "Khanna", "Samrala"],
  },
};

export const INDIAN_STATES = Object.keys(INDIA_LOCATIONS);

export function getDistrictsForState(state: string): string[] {
  return Object.keys(INDIA_LOCATIONS[state] || INDIA_LOCATIONS.Maharashtra);
}

export function getTalukasForDistrict(state: string, district: string): string[] {
  const stateMap = INDIA_LOCATIONS[state] || INDIA_LOCATIONS.Maharashtra;
  return stateMap[district] || Object.values(stateMap)[0] || ["Karveer"];
}
