import { CustomPickupStation } from '../types';

export interface PickupStation {
  id: string;
  name: string;
  agency: 'Rohal Official Hub' | 'Rohal Store' | string;
  landmark: string;
  address: string;
  fee: number; // in KSh
  operatingHours: string;
  estimatedArrival: string;
  badge?: string;
}

export interface WardLocation {
  name: string;
  pickupStations: PickupStation[];
  doorstepDelivery: {
    fee: number;
    estimatedTransit: string;
    description: string;
  };
}

export interface SubcountyLocation {
  name: string;
  wards: Record<string, WardLocation>;
}

export interface CountyLocation {
  name: string;
  subcounties: Record<string, SubcountyLocation>;
}

export const KENYA_LOCATION_DATA: Record<string, CountyLocation> = {
  Nairobi: {
    name: 'Nairobi',
    subcounties: {
      Westlands: {
        name: 'Westlands',
        wards: {
          'Parklands / Highridge': {
            name: 'Parklands / Highridge',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day (2-4 Hours)',
              description: 'Direct rider delivery to your home, office or clinic in Parklands.',
            },
            pickupStations: [
              {
                id: 'nbi-west-dp',
                name: 'Diamond Plaza 2 Rohal Partner Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Diamond Plaza II, Ground Floor near Food Court',
                address: '4th Parklands Ave, Nairobi',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:30 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
                badge: 'High Availability',
              },
              {
                id: 'nbi-west-mpaka',
                name: 'Westlands Mall Courier Agent',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite Sarit Centre, Mpaka Road',
                address: 'Mpaka Road Plaza, 1st Floor',
                fee: 120,
                operatingHours: 'Mon - Sat: 8:30 AM - 6:30 PM',
                estimatedArrival: 'Same Day by 3:00 PM',
              },
              {
                id: 'nbi-west-total',
                name: 'TotalEnergies Parklands Express Drop Point',
                agency: 'Rohal Official Hub',
                landmark: 'TotalEnergies Station Parklands',
                address: 'Limuru Road / 3rd Parklands Junction',
                fee: 100,
                operatingHours: '24 Hours / 7 Days a week',
                estimatedArrival: 'Next Morning 9:00 AM',
              },
            ],
          },
          'Nairobi CBD (Starehe / Central)': {
            name: 'Nairobi CBD (Starehe / Central)',
            doorstepDelivery: {
              fee: 200,
              estimatedTransit: 'Express 1-2 Hours',
              description: 'Fast motorbike drop-off anywhere in Central Business District.',
            },
            pickupStations: [
              {
                id: 'nbi-cbd-star',
                name: 'Rohal Tech Nairobi Partner Hub - Star Mall',
                agency: 'Rohal Store',
                landmark: 'Star Mall 1st Floor, Shop F-14 (near Odeon)',
                address: 'Tom Mboya Street, Nairobi CBD',
                fee: 80,
                operatingHours: 'Mon - Sat: 7:30 AM - 7:30 PM',
                estimatedArrival: 'Same Day Delivery',
                badge: 'Recommended',
              },
              {
                id: 'nbi-cbd-wells',
                name: 'Haile Selassie Rohal Logistics Center',
                agency: 'Rohal Official Hub',
                landmark: 'Near Railway Station / Tuskys House',
                address: 'Haile Selassie Avenue, Nairobi',
                fee: 100,
                operatingHours: 'Mon - Fri: 8:00 AM - 6:00 PM, Sat: 8:00 AM - 2:00 PM',
                estimatedArrival: 'Same Day Dispatch',
              },
              {
                id: 'nbi-cbd-luthuli',
                name: 'Luthuli Avenue Rohal Express Hub',
                agency: 'Rohal Official Hub',
                landmark: 'Ramogi House Ground Floor',
                address: 'Luthuli Avenue / River Road corner',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 7:00 PM',
                estimatedArrival: 'Same Day',
              },
            ],
          },
          Kilimani: {
            name: 'Kilimani',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day (2-3 Hours)',
              description: 'Doorstep courier to residential apartments and offices in Kilimani.',
            },
            pickupStations: [
              {
                id: 'nbi-kili-yaya',
                name: 'Yaya Centre Courier Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Yaya Centre Parking Level B1',
                address: 'Argwings Kodhek Road, Kilimani',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:00 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
                badge: 'Fast Collection',
              },
              {
                id: 'nbi-kili-adlife',
                name: 'Adlife Plaza Parcel Counter',
                agency: 'Rohal Official Hub',
                landmark: 'Adlife Plaza Ground Floor',
                address: 'Ring Road Kilimani / Chania Ave',
                fee: 120,
                operatingHours: 'Mon - Sat: 8:00 AM - 7:00 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          Kileleshwa: {
            name: 'Kileleshwa',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Doorstep delivery to apartments in Kileleshwa.',
            },
            pickupStations: [
              {
                id: 'nbi-kile-kasuku',
                name: 'Kasuku Centre Pick-up Station',
                agency: 'Rohal Official Hub',
                landmark: 'Kasuku Centre Shopping Mall',
                address: 'Migaa Road / Mandera Road, Kileleshwa',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:00 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          'Karen / Langata': {
            name: 'Karen / Langata',
            doorstepDelivery: {
              fee: 300,
              estimatedTransit: 'Same-Day 3-5 Hours',
              description: 'Courier delivery to residences & compounds in Karen/Langata.',
            },
            pickupStations: [
              {
                id: 'nbi-karen-hub',
                name: 'The Hub Karen Rohal Collection Desk',
                agency: 'Rohal Official Hub',
                landmark: 'The Hub Karen Lower Level Service Area',
                address: 'Dagoretti Road, Karen',
                fee: 120,
                operatingHours: 'Mon - Sun: 9:00 AM - 7:00 PM',
                estimatedArrival: 'Same Day Evening',
              },
              {
                id: 'nbi-karen-galleria',
                name: 'Galleria Mall Parcel Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Galleria Mall near Food Court',
                address: 'Langata Road / Bomas Junction',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:30 AM - 8:00 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          'Roysambu / Kasarani (Thika Road)': {
            name: 'Roysambu / Kasarani (Thika Road)',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day (2-4 Hours)',
              description: 'Express rider along Thika Superhighway.',
            },
            pickupStations: [
              {
                id: 'nbi-trm',
                name: 'TRM (Thika Road Mall) Express Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Ground Floor Basement Entrance near Carrefour',
                address: 'Thika Superhighway Exit 7, Roysambu',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:30 PM',
                estimatedArrival: 'Same Day by 3:00 PM',
                badge: 'Popular Hub',
              },
              {
                id: 'nbi-kas-stage',
                name: 'Kasarani Sports View Courier Point',
                agency: 'Rohal Official Hub',
                landmark: 'Near Kasarani Police Station / Shell',
                address: 'Kasarani-Mwiki Road',
                fee: 100,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          'Embakasi / Eastlands': {
            name: 'Embakasi / Eastlands',
            doorstepDelivery: {
              fee: 280,
              estimatedTransit: 'Same-Day 3-5 Hours',
              description: 'Courier delivery in Donholm, Fedha, Pipeline, Utawala, JKIA.',
            },
            pickupStations: [
              {
                id: 'nbi-emb-taj',
                name: 'Taj Mall / Outering Rohal Express Station',
                agency: 'Rohal Official Hub',
                landmark: 'Near Fedha / Outering Road Stage',
                address: 'Outering Road, Embakasi',
                fee: 100,
                operatingHours: 'Mon - Sat: 8:00 AM - 7:00 PM',
                estimatedArrival: 'Same Day Dispatch',
              },
              {
                id: 'nbi-emb-utawala',
                name: 'Utawala Shoppers Parcel Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Total Station Utawala Stage',
                address: 'Eastern Bypass, Utawala',
                fee: 120,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:00 PM',
                estimatedArrival: 'Next Morning 9:00 AM',
              },
            ],
          },
        },
      },
      Starehe: {
        name: 'Starehe',
        wards: {
          'Nairobi Central (CBD)': {
            name: 'Nairobi Central (CBD)',
            doorstepDelivery: {
              fee: 200,
              estimatedTransit: 'Express 1-2 Hours',
              description: 'Fast motorbike delivery to any building in Central Business District.',
            },
            pickupStations: [
              {
                id: 'star-cbd-moya',
                name: 'Rohal Tech CBD Collection Station - Star Mall',
                agency: 'Rohal Store',
                landmark: 'Star Mall 1st Floor, Shop F-14 (near Odeon Cinema)',
                address: 'Tom Mboya Street, Nairobi CBD',
                fee: 80,
                operatingHours: 'Mon - Sat: 7:30 AM - 7:30 PM',
                estimatedArrival: 'Same Day Express',
                badge: 'Rohal Authorized Agent',
              },
              {
                id: 'star-cbd-moi',
                name: 'Moi Avenue Rohal Central Parcel Desk',
                agency: 'Rohal Official Hub',
                landmark: 'General Post Office (GPO) Counter 6',
                address: 'Kenyatta Avenue / Moi Avenue, Nairobi',
                fee: 90,
                operatingHours: 'Mon - Fri: 8:00 AM - 5:30 PM, Sat: 8:30 AM - 1:00 PM',
                estimatedArrival: 'Same Day',
              },
              {
                id: 'star-cbd-wells',
                name: 'Haile Selassie Rohal Logistics Center',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Railway Museum & Station',
                address: 'Haile Selassie Ave, Nairobi',
                fee: 100,
                operatingHours: 'Mon - Fri: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day Dispatch',
              },
            ],
          },
          Ngara: {
            name: 'Ngara',
            doorstepDelivery: {
              fee: 220,
              estimatedTransit: 'Same-Day 2 Hours',
              description: 'Courier delivery in Ngara and Fig Tree area.',
            },
            pickupStations: [
              {
                id: 'star-ngara-post',
                name: 'Ngara Rohal Partner Office',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite Fig Tree Hotel',
                address: 'Murang’a Road, Ngara',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          Pangani: {
            name: 'Pangani',
            doorstepDelivery: {
              fee: 230,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Doorstep rider in Pangani estate.',
            },
            pickupStations: [
              {
                id: 'star-pangani-shell',
                name: 'Pangani Girls Shell Station Courier Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Near Pangani Girls High School Roundabout',
                address: 'Thika Road / Juja Road Junction',
                fee: 100,
                operatingHours: '24 Hours',
                estimatedArrival: 'Same Day Evening',
              },
            ],
          },
        },
      },
      'Dagoretti North': {
        name: 'Dagoretti North',
        wards: {
          Kilimani: {
            name: 'Kilimani',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day (2-3 Hours)',
              description: 'Direct courier to Kilimani.',
            },
            pickupStations: [
              {
                id: 'dag-kili-yaya',
                name: 'Yaya Centre Parcel Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Yaya Centre Parking Level B1',
                address: 'Argwings Kodhek Road, Kilimani',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:00 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
              },
            ],
          },
          Lavington: {
            name: 'Lavington',
            doorstepDelivery: {
              fee: 270,
              estimatedTransit: 'Same-Day (2-4 Hours)',
              description: 'Direct courier to residential gates in Lavington.',
            },
            pickupStations: [
              {
                id: 'dag-lav-mall',
                name: 'Lavington Mall Courier Counter',
                agency: 'Rohal Official Hub',
                landmark: 'Lavington Mall 1st Floor Entrance',
                address: 'James Gichuru Road, Lavington',
                fee: 120,
                operatingHours: 'Mon - Sat: 8:30 AM - 7:00 PM',
                estimatedArrival: 'Same Day by 4:30 PM',
              },
            ],
          },
          Kawangware: {
            name: 'Kawangware',
            doorstepDelivery: {
              fee: 240,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Courier delivery along Naivasha Road & Kawangware.',
            },
            pickupStations: [
              {
                id: 'dag-kaw-56',
                name: 'Kawangware Stage 56 Parcel Office',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Equity Bank Kawangware',
                address: 'Naivasha Road, Stage 56',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day',
              },
            ],
          },
        },
      },
      Roysambu: {
        name: 'Roysambu',
        wards: {
          'Roysambu Ward': {
            name: 'Roysambu Ward',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Delivery to apartments in Roysambu & Lumumba Drive.',
            },
            pickupStations: [
              {
                id: 'roy-trm-locker',
                name: 'TRM (Thika Road Mall) Pickup Hub',
                agency: 'Rohal Official Hub',
                landmark: 'Near Basement Parking Payment Desk',
                address: 'Thika Road Exit 7, Roysambu',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 9:00 PM',
                estimatedArrival: 'Same Day Afternoon',
                badge: 'Most Popular',
              },
            ],
          },
          Zimmerman: {
            name: 'Zimmerman',
            doorstepDelivery: {
              fee: 260,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Doorstep drop-off in Zimmerman.',
            },
            pickupStations: [
              {
                id: 'roy-zim-base',
                name: 'Zimmerman Base Stage Parcel Counter',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite Deliverance Church Zimmerman',
                address: 'Kamiti Road, Zimmerman',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 7:30 PM',
                estimatedArrival: 'Same Day',
              },
            ],
          },
          'Kahawa West': {
            name: 'Kahawa West',
            doorstepDelivery: {
              fee: 270,
              estimatedTransit: 'Same-Day 3-4 Hours',
              description: 'Doorstep courier to Kahawa West.',
            },
            pickupStations: [
              {
                id: 'roy-kah-round',
                name: 'Kahawa West Roundabout Courier Hub',
                agency: 'Rohal Official Hub',
                landmark: 'Next to QuickMart Kahawa West',
                address: 'Northern Bypass Road',
                fee: 100,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
        },
      },
    },
  },
  'Uasin Gishu (Eldoret)': {
    name: 'Uasin Gishu (Eldoret)',
    subcounties: {
      Ainabkoi: {
        name: 'Ainabkoi',
        wards: {
          Kapsoya: {
            name: 'Kapsoya',
            doorstepDelivery: {
              fee: 150,
              estimatedTransit: 'Express 1-2 Hours',
              description: 'Fast local dispatch from Rohal Tarita Centre store.',
            },
            pickupStations: [
              {
                id: 'eld-rohal-flagship',
                name: 'Rohal Technologies Flagship Store - Tarita Centre',
                agency: 'Rohal Store',
                landmark: 'Tarita Centre 4th Floor, Room 33 (Opp. Zion Mall)',
                address: 'Uganda Road, Eldoret CBD',
                fee: 0,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
                estimatedArrival: 'Ready for Instant Collection Today',
                badge: 'FREE STORE PICKUP',
              },
              {
                id: 'eld-kapsoya-total',
                name: 'Kapsoya TotalEnergies Courier Hub',
                agency: 'Rohal Official Hub',
                landmark: 'Total Station near Kapsoya Stage',
                address: 'Eldoret - Nakuru Highway, Kapsoya',
                fee: 70,
                operatingHours: '24 Hours / 7 Days',
                estimatedArrival: 'Same Day by 2:00 PM',
              },
            ],
          },
          'Kaptagat / Olare': {
            name: 'Kaptagat / Olare',
            doorstepDelivery: {
              fee: 200,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Local delivery along Kaptagat Road.',
            },
            pickupStations: [
              {
                id: 'eld-kaptagat-center',
                name: 'Kaptagat Junction Parcel Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Near Kaptagat Girls High School Junction',
                address: 'Elgeyo Marakwet Road',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day by 3:00 PM',
              },
            ],
          },
        },
      },
      Kapseret: {
        name: 'Kapseret',
        wards: {
          'Langas / Elgon View': {
            name: 'Langas / Elgon View',
            doorstepDelivery: {
              fee: 150,
              estimatedTransit: 'Express 1-2 Hours',
              description: 'Same day motorbike dispatch to Langas, Elgon View, Annex.',
            },
            pickupStations: [
              {
                id: 'eld-rohal-main',
                name: 'Rohal Store - Tarita Centre Eldoret',
                agency: 'Rohal Store',
                landmark: 'Tarita Centre 4th Floor Room 33',
                address: 'Uganda Road, Eldoret',
                fee: 0,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
                estimatedArrival: 'Instant Collection',
                badge: 'FREE STORE PICKUP',
              },
              {
                id: 'eld-langas-stage',
                name: 'Langas Kapsabet Road Drop Point',
                agency: 'Rohal Official Hub',
                landmark: 'Langas Stage near Naivas Supermarket',
                address: 'Kapsabet - Eldoret Road',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:00 AM - 7:00 PM',
                estimatedArrival: 'Same Day within 2 Hours',
              },
            ],
          },
          'Simat / Kapseret': {
            name: 'Simat / Kapseret',
            doorstepDelivery: {
              fee: 180,
              estimatedTransit: 'Same-Day 2 Hours',
              description: 'Delivery towards Eldoret International Airport axis.',
            },
            pickupStations: [
              {
                id: 'eld-airport-wells',
                name: 'Eldoret Airport Road Rohal Logistics Depot',
                agency: 'Rohal Official Hub',
                landmark: 'Near Airport Junction Roundabout',
                address: 'Kisumu - Eldoret Highway',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day Dispatch',
              },
            ],
          },
        },
      },
      Turbo: {
        name: 'Turbo',
        wards: {
          Huruma: {
            name: 'Huruma',
            doorstepDelivery: {
              fee: 150,
              estimatedTransit: 'Express 1-2 Hours',
              description: 'Quick drop in Huruma, Maili Nne, Mwenderi.',
            },
            pickupStations: [
              {
                id: 'eld-huruma-posta',
                name: 'Maili Nne / Huruma Rohal Partner Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Maili Nne Stage',
                address: 'Uganda Highway, Huruma',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day 2 Hours',
              },
            ],
          },
          'Kamagut / Turbo Town': {
            name: 'Kamagut / Turbo Town',
            doorstepDelivery: {
              fee: 220,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Delivery to Turbo Town and environs along Webuye Highway.',
            },
            pickupStations: [
              {
                id: 'eld-turbo-center',
                name: 'Turbo Town Rohal Smart Locker Agent',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite Turbo Sub-County Hospital',
                address: 'Eldoret - Malaba Highway',
                fee: 100,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
              },
            ],
          },
        },
      },
      Kesses: {
        name: 'Kesses',
        wards: {
          'Moi University / Cheptiret': {
            name: 'Moi University / Cheptiret',
            doorstepDelivery: {
              fee: 200,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Doorstep delivery to Moi University Main Campus & Cheptiret.',
            },
            pickupStations: [
              {
                id: 'eld-moi-campus',
                name: 'Moi University Main Campus Stage Point',
                agency: 'Rohal Official Hub',
                landmark: 'Student Centre Commercial Arcade',
                address: 'Moi University Main Gate Road, Kesses',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:30 AM - 7:00 PM',
                estimatedArrival: 'Same Day Afternoon',
                badge: 'Campus Favorite',
              },
              {
                id: 'eld-cheptiret-junc',
                name: 'Cheptiret Junction Courier Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Cheptiret TotalEnergies Station',
                address: 'Nakuru - Eldoret Highway',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day by 3:00 PM',
              },
            ],
          },
        },
      },
      Moiben: {
        name: 'Moiben',
        wards: {
          'Moiben Town': {
            name: 'Moiben Town',
            doorstepDelivery: {
              fee: 200,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Direct motorbike and van delivery to Moiben Town and environs.',
            },
            pickupStations: [
              {
                id: 'eld-moiben-posta',
                name: 'Moiben Rohal Partner Parcel Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite Moiben Sub-County Offices',
                address: 'Moiben Trading Centre',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day by 2:30 PM',
                badge: 'Verified Desk',
              },
              {
                id: 'eld-moiben-wells',
                name: 'Moiben Centre Courier Point',
                agency: 'Rohal Official Hub',
                landmark: 'Near Moiben Health Centre Junction',
                address: 'Iten - Moiben Road',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day Dispatch',
              },
            ],
          },
          'Kimumu / Chepkoilel (UoE)': {
            name: 'Kimumu / Chepkoilel (UoE)',
            doorstepDelivery: {
              fee: 150,
              estimatedTransit: 'Express 1-2 Hours',
              description: 'Fast local delivery to University of Eldoret, Kimumu, and Chepkoilel.',
            },
            pickupStations: [
              {
                id: 'eld-kimumu-uoeld',
                name: 'University of Eldoret (UoE) Main Gate Hub',
                agency: 'Rohal Official Hub',
                landmark: 'UoE Gate Stage, Commercial Arcade Shop #3',
                address: 'Eldoret - Iten Road, Chepkoilel',
                fee: 60,
                operatingHours: 'Mon - Sat: 7:30 AM - 7:30 PM',
                estimatedArrival: 'Express (1-2 Hours)',
                badge: 'CAMPUS FAVORITE',
              },
              {
                id: 'eld-kimumu-total',
                name: 'Kimumu TotalEnergies Drop Point',
                agency: 'Rohal Official Hub',
                landmark: 'TotalEnergies Station Kimumu',
                address: 'Iten Road, Kimumu',
                fee: 70,
                operatingHours: '24 Hours / 7 Days',
                estimatedArrival: 'Same Day 2 Hours',
              },
            ],
          },
          Sergoit: {
            name: 'Sergoit',
            doorstepDelivery: {
              fee: 220,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Delivery to Sergoit and surrounding farms along Iten Road.',
            },
            pickupStations: [
              {
                id: 'eld-sergoit-junction',
                name: 'Sergoit Junction Parcel Point',
                agency: 'Rohal Official Hub',
                landmark: 'Sergoit Junction near Total Station',
                address: 'Eldoret - Iten Highway',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          'Karuna / Meibeki': {
            name: 'Karuna / Meibeki',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day Afternoon',
              description: 'Doorstep dispatch to Karuna and Meibeki centres.',
            },
            pickupStations: [
              {
                id: 'eld-karuna-centre',
                name: 'Karuna Farmers Hub Agent',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Karuna Secondary School',
                address: 'Karuna Market',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:00 PM',
                estimatedArrival: 'Same Day 3:00 PM',
              },
            ],
          },
          Tembelio: {
            name: 'Tembelio',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day Afternoon',
              description: 'Delivery to Tembelio area.',
            },
            pickupStations: [
              {
                id: 'eld-tembelio-stage',
                name: 'Tembelio Stage Drop Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Near Tembelio Chief\'s Office',
                address: 'Moiben - Tembelio Road',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:00 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
              },
            ],
          },
        },
      },
      Soy: {
        name: 'Soy',
        wards: {
          "Moi's Bridge": {
            name: "Moi's Bridge",
            doorstepDelivery: {
              fee: 220,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Doorstep courier to Moi\'s Bridge town, railway and market.',
            },
            pickupStations: [
              {
                id: 'eld-moisbridge-wells',
                name: "Moi's Bridge Rohal Branch Hub",
                agency: 'Rohal Official Hub',
                landmark: 'Opposite National Bank of Kenya',
                address: 'Eldoret - Kitale Highway',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day 3:00 PM',
                badge: 'Express Hub',
              },
              {
                id: 'eld-moisbridge-posta',
                name: "Moi's Bridge Rohal Partner",
                agency: 'Rohal Official Hub',
                landmark: 'Railway Road, Moi\'s Bridge CBD',
                address: 'Rohal Partner Building',
                fee: 80,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:00 PM',
                estimatedArrival: 'Same Day 3:30 PM',
              },
            ],
          },
          Matunda: {
            name: 'Matunda',
            doorstepDelivery: {
              fee: 240,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Delivery across Matunda Commercial Zone and environs.',
            },
            pickupStations: [
              {
                id: 'eld-matunda-rohal-hub',
                name: 'Matunda Stage Rohal Hub',
                agency: 'Rohal Official Hub',
                landmark: 'Near Matunda Total Service Station',
                address: 'Kitale - Eldoret Road',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
                estimatedArrival: 'Same Day by 3:00 PM',
              },
            ],
          },
          Ziwa: {
            name: 'Ziwa',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day 3 Hours',
              description: 'Delivery to Ziwa Sirikwa and Sub-County Hospital zone.',
            },
            pickupStations: [
              {
                id: 'eld-ziwa-centre',
                name: 'Ziwa Sub-County Hospital Courier Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Ziwa Hospital Gate Junction',
                address: 'Ziwa Market Main Street',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day by 3:30 PM',
              },
            ],
          },
          'Segero / Barsombe': {
            name: 'Segero / Barsombe',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day Afternoon',
              description: 'Doorstep parcel delivery to Segero and Barsombe.',
            },
            pickupStations: [
              {
                id: 'eld-segero-desk',
                name: 'Segero Farmers Hub Drop Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Segero Centre Market Square',
                address: 'Eldoret - Ziwa Highway',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:00 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
              },
            ],
          },
        },
      },
    },
  },
  Kiambu: {
    name: 'Kiambu',
    subcounties: {
      Ruiru: {
        name: 'Ruiru',
        wards: {
          'Kahawa Sukari / Wendani': {
            name: 'Kahawa Sukari / Wendani',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Delivery along Thika Superhighway.',
            },
            pickupStations: [
              {
                id: 'kbu-sukari-quick',
                name: 'Kahawa Sukari QuickMart Partner Point',
                agency: 'Rohal Official Hub',
                landmark: 'Kahawa Sukari Commercial Centre',
                address: 'Baringo Road / Thika Superhighway',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:00 AM - 8:30 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
          'Ruiru Town': {
            name: 'Ruiru Town',
            doorstepDelivery: {
              fee: 260,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Delivery in Ruiru town and Kihunguro.',
            },
            pickupStations: [
              {
                id: 'kbu-ruiru-posta',
                name: 'Ruiru Rohal Partner Depot',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Ruiru Subcounty Offices',
                address: 'Ruiru - Kamiti Road',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day',
              },
            ],
          },
        },
      },
      'Thika Town': {
        name: 'Thika Town',
        wards: {
          'Thika CBD / Section 9': {
            name: 'Thika CBD / Section 9',
            doorstepDelivery: {
              fee: 280,
              estimatedTransit: 'Same-Day 3-5 Hours',
              description: 'Doorstep drop across Thika town.',
            },
            pickupStations: [
              {
                id: 'kbu-thika-wells',
                name: 'Thika Rohal Logistics Hub - Kwame Nkrumah',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Naivas Thika',
                address: 'Kwame Nkrumah Street, Thika',
                fee: 110,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day Dispatch',
              },
              {
                id: 'kbu-thika-rohal-hub',
                name: 'Thika Ananas Mall Rohal Express Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Ananas Mall Ground Floor',
                address: 'Garissa Road, Makongeni Thika',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:30 AM - 8:00 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
        },
      },
    },
  },
  Nakuru: {
    name: 'Nakuru',
    subcounties: {
      'Nakuru Town East': {
        name: 'Nakuru Town East',
        wards: {
          'Nakuru CBD / Biashara': {
            name: 'Nakuru CBD / Biashara',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day 2-4 Hours',
              description: 'Direct courier delivery in Nakuru town.',
            },
            pickupStations: [
              {
                id: 'nak-cbd-rohal-depot',
                name: 'Kenyatta Avenue Rohal Logistics Depot',
                agency: 'Rohal Official Hub',
                landmark: 'Next to Westside Mall',
                address: 'Kenyatta Avenue, Nakuru CBD',
                fee: 100,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day by 3:00 PM',
                badge: 'Central Depot',
              },
              {
                id: 'nak-cbd-rohal-locker',
                name: 'Nakuru Golden Life Mall Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Ground Floor near Elevator',
                address: 'George Morara Road, Nakuru',
                fee: 90,
                operatingHours: 'Mon - Sun: 8:30 AM - 8:00 PM',
                estimatedArrival: 'Same Day',
              },
            ],
          },
          'Section 58 / Naka': {
            name: 'Section 58 / Naka',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day 2-3 Hours',
              description: 'Doorstep delivery in Section 58 and Milimani Nakuru.',
            },
            pickupStations: [
              {
                id: 'nak-sec58-total',
                name: 'Section 58 TotalEnergies Drop Counter',
                agency: 'Rohal Official Hub',
                landmark: 'Total Station Section 58',
                address: 'Nairobi - Nakuru Highway',
                fee: 90,
                operatingHours: '24 Hours',
                estimatedArrival: 'Same Day Evening',
              },
            ],
          },
        },
      },
      Naivasha: {
        name: 'Naivasha',
        wards: {
          'Naivasha Town / Viwandani': {
            name: 'Naivasha Town / Viwandani',
            doorstepDelivery: {
              fee: 280,
              estimatedTransit: 'Same-Day 3-5 Hours',
              description: 'Delivery in Naivasha town and hotels along Moi South Lake Road.',
            },
            pickupStations: [
              {
                id: 'nak-naiv-rohal',
                name: 'Naivasha Rohal Collection Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Near Buffalo Mall Naivasha',
                address: 'Mbaria Kaniu Road, Naivasha',
                fee: 100,
                operatingHours: 'Mon - Sat: 8:00 AM - 5:30 PM',
                estimatedArrival: 'Same Day Afternoon',
              },
            ],
          },
        },
      },
    },
  },
  Mombasa: {
    name: 'Mombasa',
    subcounties: {
      'Mvita (Island)': {
        name: 'Mvita (Island)',
        wards: {
          'Mombasa CBD / Digo Road': {
            name: 'Mombasa CBD / Digo Road',
            doorstepDelivery: {
              fee: 350,
              estimatedTransit: 'Next-Day Morning (Express Flight/Bus)',
              description: 'Doorstep courier across Mombasa Island.',
            },
            pickupStations: [
              {
                id: 'msa-cbd-rohal-hub',
                name: 'Mombasa Rohal Logistics Hub - Digo Road',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite GPO Mombasa',
                address: 'Digo Road, Mombasa Island',
                fee: 150,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Next Morning 9:00 AM',
                badge: 'Coast Hub',
              },
              {
                id: 'msa-cbd-rohal-depot',
                name: 'Moi Avenue Rohal Express Depot',
                agency: 'Rohal Official Hub',
                landmark: 'Near Elephant Tusks Landmark',
                address: 'Moi Avenue, Mombasa',
                fee: 130,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
                estimatedArrival: 'Next Morning 9:30 AM',
              },
            ],
          },
        },
      },
      Nyali: {
        name: 'Nyali',
        wards: {
          'Nyali Cinemax / Links Road': {
            name: 'Nyali Cinemax / Links Road',
            doorstepDelivery: {
              fee: 380,
              estimatedTransit: 'Next-Day Morning',
              description: 'Direct courier to Nyali residences & estates.',
            },
            pickupStations: [
              {
                id: 'msa-nyali-centre',
                name: 'Nyali Centre Parcel Desk',
                agency: 'Rohal Official Hub',
                landmark: 'Nyali Centre Ground Floor',
                address: 'Links Road, Nyali',
                fee: 150,
                operatingHours: 'Mon - Sun: 8:30 AM - 8:30 PM',
                estimatedArrival: 'Next Morning 10:00 AM',
              },
            ],
          },
        },
      },
    },
  },
  Kisumu: {
    name: 'Kisumu',
    subcounties: {
      'Kisumu Central': {
        name: 'Kisumu Central',
        wards: {
          'Kisumu CBD / Milimani': {
            name: 'Kisumu CBD / Milimani',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day (2-4 Hours from Eldoret)',
              description: 'Fast regional bus courier from Eldoret hub to Kisumu.',
            },
            pickupStations: [
              {
                id: 'ksm-cbd-wells',
                name: 'Oginga Odinga Rohal Logistics Depot',
                agency: 'Rohal Official Hub',
                landmark: 'Opposite Swan Centre',
                address: 'Oginga Odinga Street, Kisumu',
                fee: 110,
                operatingHours: 'Mon - Sat: 8:00 AM - 6:00 PM',
                estimatedArrival: 'Same Day by 4:00 PM',
                badge: 'Fast Regional Transit',
              },
              {
                id: 'ksm-cbd-mega',
                name: 'Mega City Mall Rohal Express Locker',
                agency: 'Rohal Official Hub',
                landmark: 'Mega City Mall Basement',
                address: 'Nairobi Road, Kisumu',
                fee: 100,
                operatingHours: 'Mon - Sun: 8:30 AM - 8:00 PM',
                estimatedArrival: 'Same Day Evening',
              },
            ],
          },
          'Kondele / Mamboleo': {
            name: 'Kondele / Mamboleo',
            doorstepDelivery: {
              fee: 250,
              estimatedTransit: 'Same-Day (3-5 Hours)',
              description: 'Courier delivery to Kondele, Mamboleo, and Kibos.',
            },
            pickupStations: [
              {
                id: 'ksm-kondele-quick',
                name: 'Kondele Flyover QuickMart Agent',
                agency: 'Rohal Official Hub',
                landmark: 'Near Kondele Police Roundabout',
                address: 'Kisumu - Kakamega Road',
                fee: 90,
                operatingHours: 'Mon - Sat: 8:00 AM - 7:30 PM',
                estimatedArrival: 'Same Day by 4:30 PM',
              },
            ],
          },
        },
      },
    },
  },
};

// Comprehensive dictionary of official subcounties for all 47 Kenyan Counties
export const ALL_KENYAN_SUBCOUNTIES: Record<string, string[]> = {
  'Uasin Gishu (Eldoret)': ['Ainabkoi', 'Kapseret', 'Kesses', 'Moiben', 'Soy', 'Turbo'],
  'Uasin Gishu': ['Ainabkoi', 'Kapseret', 'Kesses', 'Moiben', 'Soy', 'Turbo'],
  'Nairobi': ['Westlands', 'Dagoretti North', 'Dagoretti South', 'Langata', 'Kibra', 'Roysambu', 'Kasarani', 'Ruaraka', 'Embakasi South', 'Embakasi North', 'Embakasi Central', 'Embakasi East', 'Embakasi West', 'Makadara', 'Kamukunji', 'Starehe', 'Mathare'],
  'Mombasa': ['Changamwe', 'Jomvu', 'Kisauni', 'Nyali', 'Likoni', 'Mvita (CBD)'],
  'Kisumu': ['Kisumu Central', 'Kisumu East', 'Kisumu West', 'Muhoroni', 'Nyakach', 'Nyando', 'Seme'],
  'Nakuru': ['Nakuru Town East', 'Nakuru Town West', 'Naivasha', 'Gilgil', 'Molo', 'Rongai', 'Subukia', 'Njoro', 'Kuresoi North', 'Kuresoi South', 'Bahati'],
  'Kiambu': ['Ruiru', 'Thika Town', 'Juja', 'Kiambu Town', 'Limuru', 'Kikuyu', 'Kabete', 'Githunguri', 'Lari', 'Gatundu South', 'Gatundu North'],
  'Machakos': ['Machakos Town', 'Mavoko (Athi River / Syokimau)', 'Kangundo', 'Matungulu', 'Kathiani', 'Yatta', 'Masinga', 'Mwala'],
  'Kajiado': ['Kajiado North (Ngong / Rongai)', 'Kajiado East (Kitengela)', 'Kajiado Central', 'Kajiado West', 'Kajiado South (Loitokitok)'],
  'Nandi': ['Emgwen (Kapsabet)', 'Mosop', 'Tinderet', 'Nandi Hills', 'Aldai', 'Chesumei'],
  'Trans Nzoia (Kitale)': ['Cherangany', 'Kiminini', 'Saboti (Kitale Town)', 'Endebess', 'Kwanza'],
  'Trans Nzoia': ['Cherangany', 'Kiminini', 'Saboti (Kitale Town)', 'Endebess', 'Kwanza'],
  'Bungoma': ['Kanduyi (Bungoma Town)', 'Webuye East', 'Webuye West', 'Kimilili', 'Sirisia', 'Tongaren', 'Bumula', 'Kabuchai', 'Mt. Elgon'],
  'Kakamega': ['Lurambi (Kakamega Town)', 'Malava', 'Shinyalu', 'Mumias West', 'Mumias East', 'Matungu', 'Butere', 'Navakholo', 'Ikolomani', 'Khwisero', 'Lugari', 'Likuyani'],
  'Kericho': ['Ainamoi (Kericho Town)', 'Belgut', 'Bureti', 'Kipkelion East', 'Kipkelion West', 'Soin/Sigowet'],
  'Bomet': ['Bomet Central', 'Bomet East', 'Chepalungu', 'Sotik', 'Konoin'],
  'Nyeri': ['Nyeri Town', 'Kieni East', 'Kieni West', 'Mathira East (Karatina)', 'Mathira West', 'Othaya', 'Mukurweini', 'Tetu'],
  'Meru': ['Imenti North (Meru Town)', 'Imenti South', 'Imenti Central', 'Tigania East', 'Tigania West', 'Tigania Central', 'Igembe North', 'Igembe South', 'Igembe Central', 'Buuri'],
  'Kilifi': ['Kilifi North', 'Kilifi South', 'Malindi', 'Magarini', 'Kaloleni', 'Rabai', 'Ganze'],
  'Laikipia': ['Laikipia East (Nanyuki)', 'Laikipia West (Nyahururu)', 'Laikipia North'],
  'Elgeyo Marakwet': ['Keiyo North (Iten)', 'Keiyo South', 'Marakwet East', 'Marakwet West (Kapsowar)'],
  'Baringo': ['Baringo Central (Kabarnet)', 'Baringo North', 'Baringo South', 'Eldama Ravine', 'Mogotio', 'Tiaty'],
  'Vihiga': ['Vihiga (Mbale)', 'Sabatia', 'Hamisi', 'Luanda', 'Emuhaya'],
  'Busia': ['Matayos (Busia Town)', 'Teso North', 'Teso South', 'Nambale', 'Butula', 'Funyula', 'Budalangi'],
  'Siaya': ['Alego Usonga (Siaya Town)', 'Bondo', 'Rarieda', 'Gem', 'Ugenya', 'Ugunja'],
  'Homa Bay': ['Homa Bay Town', 'Ndhiwa', 'Rachuonyo South', 'Rachuonyo North', 'Suba North', 'Suba South', 'Rangwe', 'Kabondo Kasipul'],
  'Migori': ['Suna East (Migori Town)', 'Suna West', 'Rongo', 'Awendo', 'Kuria West (Kehancha)', 'Kuria East', 'Nyatike', 'Uriri'],
  'Kisii': ['Kitutu Chache South (Kisii CBD)', 'Kitutu Chache North', 'Nyaribari Chache', 'Nyaribari Masaba', 'Bonchari', 'South Mugirango', 'Bobasi', 'Bomachoge Borabu', 'Bomachoge Chache'],
  'Nyamira': ['Nyamira Town', 'Kitutu Masaba', 'West Mugirango', 'North Mugirango', 'Borabu'],
  'Narok': ['Narok North (Narok Town)', 'Narok South', 'Narok East', 'Narok West', 'Kilgoris (Trans Mara West)', 'Emurua Dikirr (Trans Mara East)'],
  'Murang\'a': ['Kiharu (Murang\'a Town)', 'Kigumo', 'Kandara', 'Gatanga', 'Maragua', 'Mathioya', 'Kangema'],
  'Kirinyaga': ['Kirinyaga Central (Kerugoya)', 'Mwea East', 'Mwea West', 'Gichugu', 'Ndia'],
  'Embu': ['Manyatta (Embu Town)', 'Runyenjes', 'Mbeere North', 'Mbeere South'],
  'Tharaka Nithi': ['Chuka (Igambang\'ombe)', 'Tharaka North', 'Tharaka South', 'Maara'],
  'Kitui': ['Kitui Central (Kitui Town)', 'Kitui West', 'Kitui East', 'Kitui Rural', 'Kitui South', 'Mwingi Central', 'Mwingi North', 'Mwingi West'],
  'Makueni': ['Makueni (Wote Town)', 'Kibwezi East', 'Kibwezi West', 'Kilome', 'Kaiti', 'Mbooni'],
  'Nyandarua': ['Ol Kalou', 'Kinangop', 'Kipipiri', 'Ndaragwa', 'Ol Joro Orok'],
  'Turkana': ['Turkana Central (Lodwar)', 'Turkana West (Kakuma)', 'Turkana North', 'Turkana South', 'Turkana East', 'Loima'],
  'West Pokot': ['Kapenguria', 'Sigor', 'Kacheliba', 'Pokot South'],
  'Samburu': ['Samburu West (Maralal)', 'Samburu East', 'Samburu North'],
  'Isiolo': ['Isiolo Town', 'Merti', 'Garbatulla'],
  'Marsabit': ['Saku (Marsabit Town)', 'Moyale', 'North Horr', 'Laisamis'],
  'Mandera': ['Mandera East', 'Mandera West', 'Mandera North', 'Mandera South', 'Banissa', 'Lafey'],
  'Wajir': ['Wajir East', 'Wajir West', 'Wajir North', 'Wajir South', 'Tarbaj', 'Eldas'],
  'Garissa': ['Garissa Township', 'Dadaab', 'Fafi', 'Ijara', 'Lagdera', 'Balambala'],
  'Tana River': ['Galole (Hola)', 'Bura', 'Garsen'],
  'Lamu': ['Lamu West', 'Lamu East'],
  'Taita Taveta': ['Voi', 'Wundanyi', 'Taveta', 'Mwatate'],
  'Kwale': ['Matuga (Kwale Town)', 'Msambweni (Diani)', 'Lungalunga', 'Kinango'],
};

export const normalizeCountyKey = (name: string): string => {
  if (!name) return '';
  const lower = name.toLowerCase().trim();
  if (lower.includes('uasin gishu') || lower === 'eldoret') return 'Uasin Gishu (Eldoret)';
  if (lower.includes('trans nzoia') || lower === 'kitale') return 'Trans Nzoia (Kitale)';
  return name.trim();
};

// Aliases for seamless access
KENYA_LOCATION_DATA['Uasin Gishu'] = KENYA_LOCATION_DATA['Uasin Gishu (Eldoret)'];
KENYA_LOCATION_DATA['Trans Nzoia'] = KENYA_LOCATION_DATA['Trans Nzoia (Kitale)'];

// Helper utilities to retrieve cascading levels
export const getAvailableCounties = (customStations?: CustomPickupStation[]): string[] => {
  const baseCounties = Object.keys(KENYA_LOCATION_DATA);
  const allSubcountyKeys = Object.keys(ALL_KENYAN_SUBCOUNTIES);
  const countySet = new Set([...baseCounties, ...allSubcountyKeys]);

  if (customStations && customStations.length > 0) {
    customStations.forEach((s) => {
      if (s.active !== false && s.county) countySet.add(s.county);
    });
  }
  // Remove empty or undefined keys
  countySet.delete('');
  return Array.from(countySet).sort();
};

export const getSubcountiesForCounty = (
  countyName: string,
  customStations?: CustomPickupStation[]
): string[] => {
  if (!countyName) return [];
  const normKey = normalizeCountyKey(countyName);
  const county = KENYA_LOCATION_DATA[normKey] || KENYA_LOCATION_DATA[countyName];
  const hardcoded = county ? Object.keys(county.subcounties) : [];
  const reference = ALL_KENYAN_SUBCOUNTIES[normKey] || ALL_KENYAN_SUBCOUNTIES[countyName] || [];

  const subSet = new Set([...hardcoded, ...reference]);
  if (subSet.size === 0) {
    subSet.add('Central / Town CBD');
  }

  if (customStations && customStations.length > 0) {
    customStations.forEach((s) => {
      if (
        s.active !== false &&
        (s.county === countyName || s.county === normKey) &&
        s.subcounty
      ) {
        subSet.add(s.subcounty);
      }
    });
  }
  return Array.from(subSet).sort();
};

export const getWardsForSubcounty = (
  countyName: string,
  subcountyName: string,
  customStations?: CustomPickupStation[]
): string[] => {
  if (!countyName || !subcountyName) return [];
  const normKey = normalizeCountyKey(countyName);
  const county = KENYA_LOCATION_DATA[normKey] || KENYA_LOCATION_DATA[countyName];
  const subcounty = county?.subcounties[subcountyName];
  const baseWards = subcounty ? Object.keys(subcounty.wards) : [];

  const wardSet = new Set(baseWards);
  if (wardSet.size === 0) {
    wardSet.add(`${subcountyName} Central`);
    wardSet.add(`${subcountyName} East`);
    wardSet.add(`${subcountyName} West`);
  }

  if (customStations && customStations.length > 0) {
    customStations.forEach((s) => {
      if (
        s.active !== false &&
        (s.county === countyName || s.county === normKey) &&
        s.subcounty === subcountyName &&
        s.ward
      ) {
        wardSet.add(s.ward);
      }
    });
  }
  return Array.from(wardSet).sort();
};

export const getWardLocationDetails = (
  countyName: string,
  subcountyName: string,
  wardName: string,
  customStations?: CustomPickupStation[]
): WardLocation | null => {
  if (!countyName || !subcountyName) return null;

  const normKey = normalizeCountyKey(countyName);
  const county = KENYA_LOCATION_DATA[normKey] || KENYA_LOCATION_DATA[countyName];
  const subcounty = county?.subcounties[subcountyName];
  const baseWard = subcounty?.wards[wardName] || (subcounty ? Object.values(subcounty.wards)[0] : null);

  // Filter matching active custom stations for this location
  const matchingCustom = (customStations || []).filter((s) => {
    if (s.active === false) return false;
    if (s.county !== countyName && s.county !== normKey) return false;
    if (s.subcounty && s.subcounty !== subcountyName) return false;
    if (s.ward && wardName && s.ward !== wardName) return false;
    return true;
  });

  const customPickupStationsMapped: PickupStation[] = matchingCustom.map((cs) => ({
    id: cs.id,
    name: cs.name,
    agency: cs.agency as any,
    landmark: cs.landmark,
    address: cs.address,
    fee: cs.fee ?? 50,
    operatingHours: cs.operatingHours || 'Mon - Sat: 8:00 AM - 6:30 PM',
    estimatedArrival: cs.estimatedArrival || '3 - 5 Business Days',
    badge: cs.badge || 'Admin Pickup Point',
  }));

  // Standard pickup station creation for every county, town, and ward (50 bob floor, 3-5 days)
  const locIdentifier = (wardName || subcountyName).toLowerCase().replace(/[^a-z0-9]/g, '-');
  const generatedStations: PickupStation[] = [
    {
      id: `station-rohal-locker-${locIdentifier}`,
      name: `${wardName || subcountyName} Rohal Smart Locker Hub`,
      agency: 'Rohal Official Hub',
      landmark: `Commercial Centre / Trading Hub near ${subcountyName}`,
      address: `${wardName ? `${wardName}, ` : ''}${subcountyName}, ${countyName}`,
      fee: 50,
      operatingHours: 'Mon - Sat: 8:00 AM - 6:30 PM',
      estimatedArrival: '3 - 5 Business Days',
      badge: 'Rohal Smart Locker',
    },
    {
      id: `station-rohal-partner-${locIdentifier}`,
      name: `${wardName || subcountyName} Rohal Partner Collection Station`,
      agency: 'Rohal Official Hub',
      landmark: `Main Stage / Market Junction, ${subcountyName}`,
      address: `${wardName ? `${wardName}, ` : ''}${subcountyName}, ${countyName}`,
      fee: 50,
      operatingHours: 'Mon - Sun: 8:00 AM - 7:30 PM',
      estimatedArrival: '3 - 5 Business Days',
      badge: 'From 50 Bob',
    },
    {
      id: `station-rohal-express-${locIdentifier}`,
      name: `${wardName || subcountyName} Rohal Express Drop Point`,
      agency: 'Rohal Official Hub',
      landmark: `${subcountyName} Commercial Centre Hub`,
      address: `${wardName ? `${wardName}, ` : ''}${subcountyName}, ${countyName}`,
      fee: 50,
      operatingHours: 'Mon - Fri: 8:30 AM - 5:00 PM, Sat: 8:30 AM - 1:00 PM',
      estimatedArrival: '3 - 5 Business Days',
      badge: 'Economy 50 Bob',
    },
  ];

  // If base ward has pre-seeded stations, update their rate to 50 bob, agency to Rohal, and transit to 3-5 days
  const baseStationsSanitized: PickupStation[] = (baseWard?.pickupStations || []).map((s) => ({
    ...s,
    name: s.name
      .replace(/Rohal Logistics Center/gi, 'Rohal Logistics Center')
      .replace(/Rohal Collection Desk/gi, 'Rohal Collection Desk')
      .replace(/Rohal Smart Locker/gi, 'Rohal Smart Locker')
      .replace(/Rohal/gi, 'Rohal')
      .replace(/Rohal Express Station/gi, 'Rohal Express Station')
      .replace(/Rohal Express Hub/gi, 'Rohal Express Hub')
      .replace(/Rohal Express Station/gi, 'Rohal Express Station')
      .replace(/Rohal Express Express/gi, 'Rohal Express')
      .replace(/Rohal Express/gi, 'Rohal Express')
      .replace(/Rohal Partner Station/gi, 'Rohal Partner Station')
      .replace(/Rohal Partner/gi, 'Rohal Partner')
      .replace(/Rohal Central Parcel Desk/gi, 'Rohal Central Parcel Desk')
      .replace(/Rohal Partner/gi, 'Rohal Partner')
      .replace(/QuickMart \/ Total Agent/gi, 'Rohal Partner Locker')
      .replace(/G4S/gi, 'Rohal'),
    agency: s.agency === 'Rohal Store' ? 'Rohal Store' : 'Rohal Official Hub',
    fee: 50,
    estimatedArrival: '3 - 5 Business Days',
  }));

  // Merge custom stations, base stations, and generated stations without ID collisions
  const existingIds = new Set<string>();
  const mergedStations: PickupStation[] = [];

  for (const s of customPickupStationsMapped) {
    if (!existingIds.has(s.id)) {
      existingIds.add(s.id);
      mergedStations.push(s);
    }
  }

  for (const s of baseStationsSanitized) {
    if (!existingIds.has(s.id)) {
      existingIds.add(s.id);
      mergedStations.push(s);
    }
  }

  // Ensure every ward has at least the standard agent stations
  for (const s of generatedStations) {
    if (!existingIds.has(s.id)) {
      existingIds.add(s.id);
      mergedStations.push(s);
    }
  }

  return {
    name: wardName || subcountyName,
    doorstepDelivery: {
      fee: 250,
      estimatedTransit: '1 - 2 Business Days',
      description: `Direct courier dispatch to your doorstep in ${wardName || subcountyName}, ${countyName}. Available when doorstep courier is chosen.`,
    },
    pickupStations: mergedStations,
  };
};
