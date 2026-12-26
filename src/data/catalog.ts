export interface CategoryNav {
  id: string;
  label: string;
  icon: string;
  description: string;
  subcategories: string[];
  itemCount: number;
}

export const CATEGORIES_METADATA: CategoryNav[] = [
  {
    id: 'Laptops & Computers',
    label: 'Laptops & Computers',
    icon: 'Laptop',
    description: 'Refurbished & Brand New HP, Dell, Lenovo, Apple MacBooks',
    subcategories: ['Laptops', 'Desktops', 'Workstations'],
    itemCount: 5,
  },
  {
    id: 'Smartphones & Tablets',
    label: 'Smartphones & Tablets',
    icon: 'Smartphone',
    description: 'Android, 4G/5G Smartphones, Nokia, Samsung, Xiaomi',
    subcategories: ['Smartphones', 'Feature Phones', 'Tablets'],
    itemCount: 5,
  },
  {
    id: 'POS Systems & Retail',
    label: 'POS Systems & Retail',
    icon: 'CreditCard',
    description: 'Touchscreen POS Terminals, Thermal Printers, Barcode Scanners',
    subcategories: ['POS Terminals', 'Receipt Printers', 'Barcode Scanners', 'POS Software'],
    itemCount: 4,
  },
  {
    id: 'Computer Accessories',
    label: 'Accessories & Upgrades',
    icon: 'HardDrive',
    description: 'Keyboards, Mice, External Hard Drives, Internal SSDs, Monitors',
    subcategories: ['Keyboards & Mice', 'External Storage', 'Internal SSDs', 'Monitors'],
    itemCount: 4,
  },
  {
    id: 'Networking & CCTV',
    label: 'Networking & Security',
    icon: 'Wifi',
    description: 'Routers, Switches, CCTV Security Cameras, DVRs, Ethernet',
    subcategories: ['Routers', 'CCTV Cameras & DVRs'],
    itemCount: 2,
  },
  {
    id: 'Power & UPS',
    label: 'Power Protection & UPS',
    icon: 'Zap',
    description: 'APC, Mercury Battery Backups, Surge Protectors, AVRs',
    subcategories: ['UPS & AVR', 'Surge Protectors'],
    itemCount: 2,
  },
  {
    id: 'Audio & Appliances',
    label: 'Appliances & TVs',
    icon: 'Tv',
    description: 'Digital Smart TVs, Microwaves, Air Fryers & Soundbars',
    subcategories: ['Kitchen Appliances', 'TVs & Entertainment'],
    itemCount: 3,
  },
];

export const KENYAN_COUNTIES = [
  'Uasin Gishu (Eldoret)',
  'Nairobi',
  'Mombasa',
  'Kisumu',
  'Nakuru',
  'Kiambu',
  'Machakos',
  'Kajiado',
  'Nandi',
  'Trans Nzoia (Kitale)',
  'Bungoma',
  'Kakamega',
  'Kericho',
  'Bomet',
  'Elgeyo Marakwet',
  'Baringo',
  'West Pokot',
  'Turkana',
  'Vihiga',
  'Busia',
  'Siaya',
  'Kisii',
  'Nyamira',
  'Homa Bay',
  'Migori',
  'Narok',
  'Nyeri',
  'Meru',
  'Embu',
  'Kirinyaga',
  "Murang'a",
  'Nyandarua',
  'Laikipia',
  'Tharaka Nithi',
  'Kitui',
  'Makueni',
  'Kilifi',
  'Kwale',
  'Taita Taveta',
  'Lamu',
  'Tana River',
  'Garissa',
  'Wajir',
  'Mandera',
  'Marsabit',
  'Isiolo',
  'Samburu',
];

export const STORE_CONTACT = {
  name: 'Rohal Technologies Ltd',
  address: 'Tarita Centre, 4th Floor, Rm 33, Eldoret, Kenya',
  pickupNote: 'Free Same-Day Collection at Eldoret Store',
  phone1: '0735 576 324',
  phone2: '0791 972 139',
  phone3: '+256 744 067 141',
  email: 'info@rohal.co.ke',
  hours: 'Monday - Saturday: 8:00 AM - 6:00 PM (Closed Sundays)',
  mpesaPaybill: '4114283',
  accountNumber: 'ROHALTECH',
  whatsappUrl:
    'https://wa.me/254735576324?text=Hello%20Rohal%20Technologies,%20I%20am%20inquiring%20about%20a%20product%20on%20your%20website.',
};

export const CATEGORIES = CATEGORIES_METADATA;
