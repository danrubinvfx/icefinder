export interface SkateSharpeningInfo {
  type: 'pro-shop' | 'counter' | 'none';
  label: string;
  hoursNote: string;
  nearestShop?: {
    name: string;
    distanceNote: string;
    hoursNote: string;
  };
}

export interface FacilityContact {
  slug: string;
  name: string;
  municipality: string;
  region?: 'metro-vancouver' | 'ottawa';
  timezone?: string;
  address?: string;
  phone: string;
  scheduleUrl: string;
  lat: number;
  lng: number;
  isOutdoor?: boolean;
  aliases?: string[];
  sharpening?: SkateSharpeningInfo;
}

export const FACILITY_CONTACTS: Record<string, FacilityContact> = {
  // Burnaby
  'rosemary-brown': {
    slug: 'rosemary-brown',
    name: 'Rosemary Brown Recreation Centre',
    municipality: 'Burnaby',
    phone: '(604) 297-4522',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&center_ids=180&viewMode=list',
    lat: 49.2186,
    lng: -122.9452,
    aliases: ['Rosemary Brown Arena', 'Rosemary Brown Rink'],
    sharpening: {
      type: 'counter',
      label: 'Rental Counter (Session Hours)',
      hoursNote: 'Available during scheduled public skate windows; call (604) 297-4522 ahead for evening/weekday availability.',
      nearestShop: {
        name: 'The Hockey Shop (Surrey)',
        distanceNote: '12 min drive via Pattullo/17',
        hoursNote: 'Mon–Fri 10:00 AM – 8:00 PM, Sat 9:30 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'kensington': {
    slug: 'kensington',
    name: 'Kensington Complex',
    municipality: 'Burnaby',
    phone: '(604) 297-4520',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&center_ids=147&viewMode=list',
    lat: 49.279,
    lng: -122.971,
    aliases: ['Kensington Complex', 'Kensington Arena'],
    sharpening: {
      type: 'counter',
      label: 'Rental Counter (Public Skates Only)',
      hoursNote: 'Limited to public skate hours; call (604) 297-4520 to confirm before arriving.',
      nearestShop: {
        name: 'Cyclone Taylor Sports (Burnaby)',
        distanceNote: '6 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'bill-copeland': {
    slug: 'bill-copeland',
    name: 'Bill Copeland Sports Centre',
    municipality: 'Burnaby',
    phone: '(604) 297-4521',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/burnaby/activity/search?onlineSiteId=0&center_ids=146&viewMode=list',
    lat: 49.2487,
    lng: -122.9757,
    aliases: ['Copeland Arena', 'Bill Copeland Sports Centre'],
    sharpening: {
      type: 'counter',
      label: 'Front Desk / Rental Counter',
      hoursNote: 'Available 30 mins prior to and during scheduled public skates. Drop-off may be required during peak weekend skates.',
      nearestShop: {
        name: 'Cyclone Taylor Sports (Burnaby)',
        distanceNote: '8 min drive (Lougheed Hwy)',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'scotia-barn': {
    slug: 'scotia-barn',
    name: 'Scotia Barn',
    municipality: 'Burnaby',
    phone: '(604) 291-0626',
    scheduleUrl: 'https://apps.daysmartrecreation.com/dash/x/#/online/canlan/programs?facility_ids=1',
    lat: 49.2575,
    lng: -122.969,
    aliases: ['8 Rinks', 'Eight Rinks', 'Burnaby 8 Rinks', 'Canlan Sports Burnaby'],
    sharpening: {
      type: 'pro-shop',
      label: 'In-House Pro Shop (Canlan Sports)',
      hoursNote: 'Open weeknights during adult hockey/leagues (approx. 5:00 PM – 10:30 PM) & all day weekends. Call (604) 291-0626 to confirm technician hours.',
    },
  },
  // Coquitlam
  'poirier': {
    slug: 'poirier',
    name: 'Poirier Sport & Leisure Complex',
    municipality: 'Coquitlam',
    phone: '(604) 927-6027',
    scheduleUrl: '/schedules/coquitlam-poirier',
    lat: 49.2608,
    lng: -122.829,
    aliases: ['Poirier Arena', 'PSLC', 'Poirier Ice Rink', 'Coquitlam Poirier'],
  },
  // Delta
  'sungod': {
    slug: 'sungod',
    name: 'Sungod Recreation Centre',
    municipality: 'Delta',
    phone: '(604) 952-3075',
    scheduleUrl: 'https://cityofdelta.perfectmind.com/24140/Clients/BookMe4BookingPages/Classes?calendarId=c9b7ca71-56dc-43e3-aec7-d976239a5660&widgetId=0da93182-93fb-4314-87bd-a8ba4ee9a4c9&embed=False',
    lat: 49.1447,
    lng: -122.9103,
    aliases: [],
  },
  'north-delta': {
    slug: 'north-delta',
    name: 'North Delta Recreation Centre',
    municipality: 'Delta',
    phone: '(604) 952-3045',
    scheduleUrl: 'https://cityofdelta.perfectmind.com/24140/Clients/BookMe4BookingPages/Classes?calendarId=c9b7ca71-56dc-43e3-aec7-d976239a5660&widgetId=0da93182-93fb-4314-87bd-a8ba4ee9a4c9&embed=False',
    lat: 49.1554,
    lng: -122.9067,
    aliases: ['North Delta Rec Centre', 'North Delta Arena'],
  },
  'south-delta': {
    slug: 'south-delta',
    name: 'South Delta Recreation Centre',
    municipality: 'Delta',
    phone: '(604) 952-3020',
    scheduleUrl: 'https://cityofdelta.perfectmind.com/24140/Clients/BookMe4BookingPages/Classes?calendarId=c9b7ca71-56dc-43e3-aec7-d976239a5660&widgetId=0da93182-93fb-4314-87bd-a8ba4ee9a4c9&embed=False',
    lat: 49.0347,
    lng: -123.0717,
    aliases: [],
  },
  'tilbury': {
    slug: 'tilbury',
    name: 'Tilbury Ice',
    municipality: 'Delta',
    phone: '(604) 952-3000',
    scheduleUrl: 'https://cityofdelta.perfectmind.com/24140/Clients/BookMe4BookingPages/Classes?calendarId=c9b7ca71-56dc-43e3-aec7-d976239a5660&widgetId=0da93182-93fb-4314-87bd-a8ba4ee9a4c9&embed=False',
    lat: 49.1332,
    lng: -123.0116,
    aliases: [],
  },
  // North Vancouver (NVRC)
  'harry-jerome': {
    slug: 'harry-jerome',
    name: 'Harry Jerome Community Recreation Centre',
    municipality: 'North Vancouver',
    phone: '(604) 987-7529',
    scheduleUrl: 'https://www.nvrc.ca/drop-in-schedules',
    lat: 49.3303,
    lng: -123.0674,
    aliases: [],
  },
  'karen-magnussen': {
    slug: 'karen-magnussen',
    name: 'Karen Magnussen Community Recreation Centre',
    municipality: 'North Vancouver',
    phone: '(604) 987-7529',
    scheduleUrl: 'https://www.nvrc.ca/drop-in-schedules',
    lat: 49.3308,
    lng: -123.0336,
    aliases: [],
  },
  // Richmond
  'richmond-ice-centre': {
    slug: 'richmond-ice-centre',
    name: 'Richmond Ice Centre',
    municipality: 'Richmond',
    phone: '(604) 448-5366',
    scheduleUrl: 'https://richmondcity.perfectmind.com/23650/Clients/BookMe4?widgetId=15f6af07-39c5-473e-b053-96653f77a406',
    lat: 49.1362,
    lng: -123.0786,
    aliases: ['RIC', 'Richmond Ice Center'],
  },
  'minoru': {
    slug: 'minoru',
    name: 'Minoru Arenas',
    municipality: 'Richmond',
    phone: '(604) 238-8465',
    scheduleUrl: 'https://richmondcity.perfectmind.com/23650/Clients/BookMe4?widgetId=15f6af07-39c5-473e-b053-96653f77a406',
    lat: 49.1633,
    lng: -123.1417,
    aliases: [],
  },
  'richmond-oval': {
    slug: 'richmond-oval',
    name: 'Richmond Olympic Oval',
    municipality: 'Richmond',
    address: '6111 River Rd, Richmond, BC V7C 0A2',
    phone: '(778) 296-1400',
    scheduleUrl: 'https://richmondoval.ca/drop_ins/drop-in-ice/',
    lat: 49.1748,
    lng: -123.1516,
    aliases: ['Richmond Oval', 'The Oval', 'ROO', 'Olympic Oval'],
  },
  // Vancouver (Park Board)
  'britannia': {
    slug: 'britannia',
    name: 'Britannia Rink',
    municipality: 'Vancouver',
    phone: '(604) 718-5800',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/vancouver/calendars?defaultCalendarId=3',
    lat: 49.2755,
    lng: -123.0714,
    aliases: [],
    sharpening: {
      type: 'none',
      label: 'No On-Site Sharpening',
      hoursNote: 'Community rink does not offer regular walk-in skate sharpening.',
      nearestShop: {
        name: 'Max-Performance Sports (East Van / Broadway)',
        distanceNote: '6 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'hillcrest': {
    slug: 'hillcrest',
    name: 'Hillcrest Rink',
    municipality: 'Vancouver',
    phone: '(604) 257-8680',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/vancouver/calendars?defaultCalendarId=3',
    lat: 49.2443,
    lng: -123.1095,
    aliases: ['Hillcrest Centre Rink', 'Hillcrest Arena', 'Hillcrest Rink'],
    sharpening: {
      type: 'counter',
      label: 'Skate Shop / Rental Counter',
      hoursNote: 'Open during scheduled public skate sessions; call (604) 257-8680 to confirm technician availability.',
      nearestShop: {
        name: 'Cyclone Taylor Sports (Oak St)',
        distanceNote: '6 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'kitsilano': {
    slug: 'kitsilano',
    name: 'Kitsilano Rink',
    municipality: 'Vancouver',
    phone: '(604) 257-6976',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/vancouver/calendars?defaultCalendarId=3',
    lat: 49.2618,
    lng: -123.1611,
    aliases: [],
    sharpening: {
      type: 'counter',
      label: 'Skate Rental Counter',
      hoursNote: 'Available during public skate windows only.',
      nearestShop: {
        name: 'Cyclone Taylor Sports (West Broadway)',
        distanceNote: '5 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'trout-lake': {
    slug: 'trout-lake',
    name: 'Trout Lake Rink',
    municipality: 'Vancouver',
    phone: '(604) 257-6955',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/vancouver/calendars?defaultCalendarId=3',
    lat: 49.2547,
    lng: -123.0645,
    aliases: ['Trout Lake Arena', 'Trout Lake Community Centre Rink', 'John Hendry Park Rink'],
    sharpening: {
      type: 'none',
      label: 'No On-Site Sharpening',
      hoursNote: 'Community rink does not offer regular walk-in skate sharpening.',
      nearestShop: {
        name: 'Max-Performance Sports (East Van / Broadway)',
        distanceNote: '5 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'sunset': {
    slug: 'sunset',
    name: 'Sunset Rink',
    municipality: 'Vancouver',
    phone: '(604) 718-6505',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/vancouver/calendars?defaultCalendarId=3',
    lat: 49.2246,
    lng: -123.0975,
    aliases: ['Sunset Arena', 'Sunset Ice Rink', 'Sunset Community Centre Rink', 'Sunset Rink Vancouver'],
    sharpening: {
      type: 'none',
      label: 'No On-Site Sharpening',
      hoursNote: 'Community rink does not offer regular walk-in skate sharpening.',
      nearestShop: {
        name: 'Cyclone Taylor Sports (Oak St)',
        distanceNote: '8 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  'killarney': {
    slug: 'killarney',
    name: 'Killarney Rink',
    municipality: 'Vancouver',
    phone: '(604) 718-8280',
    scheduleUrl: 'https://anc.ca.apm.activecommunities.com/vancouver/calendars?defaultCalendarId=3',
    lat: 49.2253,
    lng: -123.0401,
    aliases: [],
    sharpening: {
      type: 'none',
      label: 'No On-Site Sharpening',
      hoursNote: 'Community rink does not offer regular walk-in skate sharpening.',
      nearestShop: {
        name: 'Cyclone Taylor Sports (Oak St)',
        distanceNote: '10 min drive',
        hoursNote: 'Mon–Sat 10:00 AM – 6:00 PM, Sun 11:00 AM – 5:00 PM',
      },
    },
  },
  // West Vancouver & New Westminster
  'west-vancouver-arena': {
    slug: 'west-vancouver-arena',
    name: 'West Vancouver Ice Arena',
    municipality: 'West Vancouver',
    phone: '(604) 925-7270',
    scheduleUrl: 'https://westvancouver.ca/skating',
    lat: 49.3364,
    lng: -123.1706,
    aliases: [],
  },
  'moody-park': {
    slug: 'moody-park',
    name: 'Moody Park Arena',
    municipality: 'New Westminster',
    phone: '(604) 525-5301',
    scheduleUrl: 'https://www.newwestcity.ca/skating',
    lat: 49.2132,
    lng: -122.9317,
    aliases: ['Moody Park Ice Rink', 'Moody Park Rink', 'New West Arena'],
  },
  'queens-park-arena': {
    slug: 'queens-park-arena',
    name: "Queen's Park Arena",
    municipality: 'New Westminster',
    phone: '(604) 777-5111',
    scheduleUrl: 'https://www.newwestcity.ca/skating',
    lat: 49.2149,
    lng: -122.9058,
    aliases: ['Queens Park Arena', 'QPA'],
  },
  // Langley (Township of Langley)
  'george-preston': {
    slug: 'george-preston',
    name: 'George Preston Recreation Centre',
    municipality: 'Langley',
    phone: '(604) 534-3266',
    scheduleUrl: 'https://www.tol.ca/en/parks-recreation/skating-and-stick-puck-drop-in-schedule.aspx',
    lat: 49.0789,
    lng: -122.6517,
    aliases: ['GPRC', 'George Preston Arena', 'George Preston Rink'],
  },
  'aldergrove-cucc': {
    slug: 'aldergrove-cucc',
    name: 'Aldergrove Credit Union Community Centre',
    municipality: 'Langley',
    phone: '(604) 857-4299',
    scheduleUrl: 'https://www.tol.ca/en/parks-recreation/skating-and-stick-puck-drop-in-schedule.aspx',
    lat: 49.0579,
    lng: -122.4749,
    aliases: [],
  },
  // Surrey
  'north-surrey': {
    slug: 'north-surrey',
    name: 'North Surrey Sport & Ice Complex',
    municipality: 'Surrey',
    phone: '(604) 502-6300',
    scheduleUrl: 'https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?calendarId=5b599b6d-d54f-43c1-b86a-e962d9bf107b&widgetId=b4059e75-9755-401f-a7b5-d7c75361420d&embed=False',
    lat: 49.2016,
    lng: -122.8719,
    aliases: ['North Surrey Arena', 'North Surrey Ice Rink', 'North Surrey Sport & Ice Complex'],
  },
  'surrey-sport-leisure': {
    slug: 'surrey-sport-leisure',
    name: 'Surrey Sport & Leisure Complex',
    municipality: 'Surrey',
    phone: '(604) 501-5950',
    scheduleUrl: 'https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?calendarId=5b599b6d-d54f-43c1-b86a-e962d9bf107b&widgetId=b4059e75-9755-401f-a7b5-d7c75361420d&embed=False',
    lat: 49.1601,
    lng: -122.7645,
    aliases: [],
  },
  'cloverdale-ice': {
    slug: 'cloverdale-ice',
    name: 'Cloverdale Sport & Ice Complex',
    municipality: 'Surrey',
    address: '6090 176 St, Surrey, BC',
    phone: '(604) 598-7960',
    scheduleUrl: 'https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?calendarId=5b599b6d-d54f-43c1-b86a-e962d9bf107b&widgetId=b4059e75-9755-401f-a7b5-d7c75361420d&embed=False',
    lat: 49.1177,
    lng: -122.7302,
    aliases: ['Cloverdale Arena', 'Cloverdale Ice Rink', 'Cloverdale Ice'],
  },
  'south-surrey': {
    slug: 'south-surrey',
    name: 'South Surrey Arena',
    municipality: 'Surrey',
    phone: '(604) 502-6201',
    scheduleUrl: 'https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?calendarId=5b599b6d-d54f-43c1-b86a-e962d9bf107b&widgetId=b4059e75-9755-401f-a7b5-d7c75361420d&embed=False',
    lat: 49.0416,
    lng: -122.8122,
    aliases: [],
  },
  'newton-arena': {
    slug: 'newton-arena',
    name: 'Newton Arena',
    municipality: 'Surrey',
    phone: '(604) 501-5544',
    scheduleUrl: 'https://cityofsurrey.perfectmind.com/23615/Clients/BookMe4BookingPages/Classes?calendarId=5b599b6d-d54f-43c1-b86a-e962d9bf107b&widgetId=b4059e75-9755-401f-a7b5-d7c75361420d&embed=False',
    lat: 49.1321,
    lng: -122.8447,
    aliases: [],
  },
  // Planet Ice
  'planet-ice-coquitlam': {
    slug: 'planet-ice-coquitlam',
    name: 'Planet Ice Coquitlam',
    municipality: 'Coquitlam',
    phone: '(604) 941-9911',
    scheduleUrl: 'https://apps.daysmartrecreation.com/dash/x/#/online/planetice/programs?facility_ids=3',
    lat: 49.2304,
    lng: -122.8281,
    aliases: [],
  },
  'planet-ice-delta': {
    slug: 'planet-ice-delta',
    name: 'Planet Ice Delta',
    municipality: 'Delta',
    phone: '(604) 930-8727',
    scheduleUrl: 'https://apps.daysmartrecreation.com/dash/x/#/online/planetice/programs?facility_ids=5',
    lat: 49.1491,
    lng: -122.938,
    aliases: [],
  },
  'planet-ice-maple-ridge': {
    slug: 'planet-ice-maple-ridge',
    name: 'Planet Ice Maple Ridge',
    municipality: 'Maple Ridge',
    phone: '(604) 467-2883',
    scheduleUrl: 'https://apps.daysmartrecreation.com/dash/x/#/online/planetice/programs?facility_ids=4',
    lat: 49.1938,
    lng: -122.5659,
    aliases: [],
  },
  // Seasonal Outdoor Rinks
  'robson-square': {
    slug: 'robson-square',
    name: 'Robson Square Ice Rink',
    municipality: 'Vancouver',
    address: '800 Robson St, Vancouver, BC V6Z 3B7',
    phone: '(604) 646-3554',
    scheduleUrl: 'https://www.robsonsquare.com/',
    lat: 49.2827,
    lng: -123.1207,
    isOutdoor: true,
    aliases: [
      'Robson Square Skating',
      'Robson Square Outdoor Rink',
      'Downtown Vancouver Outdoor Skating',
      'Downtown Vancouver Outdoor Rink',
    ],
  },
  'shipyards-skate-plaza': {
    slug: 'shipyards-skate-plaza',
    name: 'The Shipyards Skate Plaza',
    municipality: 'North Vancouver',
    address: '125 Victory Ship Way, North Vancouver, BC V7L 0G1',
    phone: '(604) 982-8383',
    scheduleUrl: 'https://www.cnv.org/parks-recreation/the-shipyards/skate-plaza',
    lat: 49.3106,
    lng: -123.0815,
    isOutdoor: true,
    aliases: [
      'Shipyards Skating Rink',
      'Shipyards Outdoor Rink',
      'Lonsdale Quay Skate Plaza',
      'North Vancouver Outdoor Rink',
      'North Van Outdoor Rink',
    ],
  },
  // Central Ottawa (Pilot)
  'jim-durrell': {
    slug: 'jim-durrell',
    name: 'Jim Durrell Recreation Centre',
    municipality: 'Ottawa',
    region: 'ottawa',
    timezone: 'America/Toronto',
    address: '1265 Walkley Rd, Ottawa, ON K1V 6P9',
    phone: '(613) 247-4811',
    scheduleUrl: 'https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/jim-durrell-recreation-centre',
    lat: 45.3742,
    lng: -75.6681,
    aliases: ['Jim Durrell Arena', 'Jim Durrell'],
  },
  'canterbury-rec': {
    slug: 'canterbury-rec',
    name: 'Canterbury Recreation Complex',
    municipality: 'Ottawa',
    region: 'ottawa',
    timezone: 'America/Toronto',
    address: '2185 Arch St, Ottawa, ON K1G 2H5',
    phone: '(613) 580-2400',
    scheduleUrl: 'https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/canterbury-recreation-complex',
    lat: 45.3941,
    lng: -75.6476,
    aliases: ['Canterbury Arena', 'Canterbury Complex'],
  },
  'brewer-arena': {
    slug: 'brewer-arena',
    name: 'Brewer Pool and Arena',
    municipality: 'Ottawa',
    region: 'ottawa',
    timezone: 'America/Toronto',
    address: '151 Brewer Way, Ottawa, ON K1S 5T1',
    phone: '(613) 580-2400',
    scheduleUrl: 'https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/brewer-pool-and-arena',
    lat: 45.3887,
    lng: -75.6895,
    aliases: ['Brewer Arena', 'Brewer Pool & Arena'],
  },
  'ja-dulude': {
    slug: 'ja-dulude',
    name: 'J.A. Dulude Arena',
    municipality: 'Ottawa',
    region: 'ottawa',
    timezone: 'America/Toronto',
    address: '941 Clyde Ave, Ottawa, ON K1Z 5A6',
    phone: '(613) 798-1716',
    scheduleUrl: 'https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/ja-dulude-arena',
    lat: 45.3806,
    lng: -75.7366,
    aliases: ['JA Dulude Arena', 'J.A. Dulude'],
  },
  'nepean-sportsplex': {
    slug: 'nepean-sportsplex',
    name: 'Nepean Sportsplex',
    municipality: 'Ottawa',
    region: 'ottawa',
    timezone: 'America/Toronto',
    address: '1701 Woodroffe Ave, Ottawa, ON K2G 1W2',
    phone: '(613) 580-2400',
    scheduleUrl: 'https://ottawa.ca/en/recreation-and-parks/facilities/place-listing/nepean-sportsplex',
    lat: 45.3358,
    lng: -75.7582,
    aliases: ['Nepean Sportsplex Arena'],
  },
};

export function getFacilityContact(slug?: string | null): FacilityContact | undefined {
  if (!slug) return undefined;
  return FACILITY_CONTACTS[slug];
}

export function getFacilityPhone(slug?: string | null): string | undefined {
  return getFacilityContact(slug)?.phone;
}

export function getFacilityScheduleUrl(slug?: string | null): string | undefined {
  return getFacilityContact(slug)?.scheduleUrl;
}

export function getFacilityAliases(slug?: string | null): string[] {
  if (!slug) return [];
  return FACILITY_CONTACTS[slug]?.aliases ?? [];
}

export const FACILITY_SHEETS: Record<string, number> = {
  'rosemary-brown': 2,
  'kensington': 1,
  'bill-copeland': 1,
  'scotia-barn': 6,
  'poirier': 3,
  'sungod': 1,
  'north-delta': 1,
  'south-delta': 1,
  'tilbury': 2,
  'harry-jerome': 1,
  'karen-magnussen': 1,
  'richmond-ice-centre': 6,
  'minoru': 2,
  'richmond-oval': 2,
  'britannia': 1,
  'hillcrest': 1,
  'kitsilano': 1,
  'trout-lake': 1,
  'sunset': 1,
  'killarney': 1,
  'west-vancouver-arena': 1,
  'moody-park': 1,
  'queens-park-arena': 1,
  'george-preston': 1,
  'aldergrove-cucc': 1,
  'north-surrey': 3,
  'surrey-sport-leisure': 3,
  'cloverdale-ice': 2,
  'south-surrey': 1,
  'newton-arena': 1,
  'planet-ice-coquitlam': 4,
  'planet-ice-delta': 4,
  'planet-ice-maple-ridge': 2,
  'robson-square': 1,
  'shipyards-skate-plaza': 1,
  'jim-durrell': 2,
  'canterbury-rec': 1,
  'brewer-arena': 1,
  'ja-dulude': 1,
  'nepean-sportsplex': 3,
};

export function getFacilitySheets(slug?: string | null): number | undefined {
  if (!slug) return undefined;
  return FACILITY_SHEETS[slug];
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Compute Haversine distance in kilometers between two lat/lng coordinates. */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export interface NearbyFacility {
  facility: FacilityContact;
  distanceKm: number;
}

/** Return the `limit` closest tracked arenas to `slug` in the same region sorted by Haversine distance. */
export function getNearbyFacilities(slug: string, limit = 4): NearbyFacility[] {
  const origin = FACILITY_CONTACTS[slug];
  if (!origin) return [];
  const originRegion = origin.region ?? 'metro-vancouver';

  return Object.values(FACILITY_CONTACTS)
    .filter((f) => f.slug !== slug && (f.region ?? 'metro-vancouver') === originRegion)
    .map((facility) => ({
      facility,
      distanceKm: haversineDistanceKm(origin.lat, origin.lng, facility.lat, facility.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}
