export type StoreApp = {
  name: string;
  url: string;
  icon: string;
  shots: string[];
  /** Google Play download band, shown when it says something. */
  downloads?: string;
};

export type ProjectStory = {
  id: string;
  title: string;
  company: string;
  type: string;
  summary: string;
  before: string;
  challenge: string;
  solution: string;
  result: string;
  stack: string[];
  highlights: string[];
  sceneLabel: string;
  scale: string;
  storyBeats: {
    title: string;
    body: string;
  }[];
  /** Live Google Play listings for this product. */
  apps?: StoreApp[];
  /** Internal apps that run the business behind the customer app. */
  supporting?: { count: string; apps: string[] };
  /** Where the app runs, shown on its tile when it is not a Play Store app. */
  platform?: string;
  /** Real screens from the running app, for the gallery in the detail panel. */
  gallery?: Screen[];
  /** What each part of the product does, for the detail panel. */
  modules?: Module[];
};

/** One captured screen. Private details are blurred in the image itself. */
export type Screen = {
  src: string;
  label: string;
  /** Optional heading the screen is grouped under, such as a user role. */
  group?: string;
};

export type Module = {
  title: string;
  items: string[];
};

export type WebProject = {
  id: string;
  name: string;
  kind: string;
  origin: string;
  market: string;
  url: string;
  displayUrl: string;
  summary: string;
  points: string[];
  builtWith: string;
  /** 4:5 screenshot of the first screen. */
  plate: string;
  /** Tall screenshot of the page, scrolled inside the detail panel. */
  tall: string;
  /** Tile colours, taken from each site's own brand. */
  tile: { bg: string; fg: string; accent: string };
  /** Landscape screenshot used on the tile in place of the portrait plate. */
  tileImage?: string;
  /** Real screens from the product, shown as a gallery instead of the scrolling page. */
  gallery?: Screen[];
  /** Width / height of the gallery screenshots, as a CSS aspect-ratio. */
  galleryAspect?: string;
  /** What each part of the product does, for the detail panel. */
  modules?: Module[];
  /** The mobile apps that belong to the platform, with their store listings. */
  apps?: CompanionApp;
};

/** A platform's own mobile app, listed on Google Play and the App Store. */
export type CompanionApp = {
  name: string;
  icon: string;
  shots: string[];
  play?: string;
  appStore?: string;
  downloads?: string;
};

export const profile = {
  name: 'Arbaan Qureshi',
  role: 'Senior software engineer',
  /** The role I am growing into, shown as a journey in the hero. */
  becoming: 'Forward deployed engineer',
  /** One line on what that role means, under the journey in the hero. */
  becomingNote: 'Learning to work inside customer teams and ship what they actually need.',
  company: 'VirtuProse',
  location: 'Bangalore, India',
  email: 'mergeme2@gmail.com',
  phone: '+91 9164444469',
  github: 'https://github.com/arbaan-max',
  linkedin: 'https://www.linkedin.com/in/arbaan-flutter-developer/',
  headline: 'Apps, websites and business software, built end to *end.*',
  intro:
    "I'm Arbaan Qureshi. For 5+ years I've shipped Flutter apps, online stores and ERP systems for companies in India, Kuwait and Saudi Arabia.",
};

export const navItems = [
  { label: 'Work', href: '#work' },
  { label: 'Apps', href: '#apps' },
  { label: 'About', href: '#about' },
  { label: 'Experience', href: '#experience' },
];

/** The About paragraph. Image entries render as small inline plates. */
export const aboutStory: (string | { img: string; alt: string })[] = [
  'I started in Flutter, building apps for schools, a news publisher and a twelve-app quick-commerce business. At VirtuProse I now build for the web as well: online stores',
  { img: '/projects/lily-eve-plate.webp', alt: 'Lily Eve flower store' },
  'venue sites',
  { img: '/projects/traped-plate.webp', alt: 'Traped escape rooms' },
  'and ERP software',
  { img: '/projects/orvia-plate.webp', alt: 'ORVIA ERP sign-in' },
  'for companies in Kuwait, Saudi Arabia and India.',
];

export const services = [
  {
    title: 'Mobile apps',
    body: 'Flutter apps for Android and iOS, and for desktop and TV when the product needs them.',
  },
  {
    title: 'Websites and stores',
    body: 'Next.js sites and online stores in English and Arabic, from the first layout to launch.',
  },
  {
    title: 'Business software',
    body: 'ERP systems, dashboards and admin panels, with the APIs and databases behind them.',
  },
];

export const toolGroups = [
  { title: 'Apps', items: ['Flutter', 'Dart', 'Android and iOS', 'Windows and macOS', 'TV apps'] },
  { title: 'Web', items: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Arabic and RTL layouts'] },
  { title: 'State and structure', items: ['BLoC and Cubit', 'Riverpod', 'Clean Architecture', 'Code review'] },
  { title: 'Backend', items: ['Node.js', 'Express.js', 'MongoDB', 'Firebase', 'REST APIs'] },
];

export const webProjects: WebProject[] = [
  {
    id: 'traped',
    name: 'Traped',
    kind: 'Escape-room venue site',
    origin: 'VirtuProse',
    market: 'Salmiya, Kuwait',
    url: 'https://traped-nu.vercel.app/',
    displayUrl: 'traped-nu.vercel.app',
    summary:
      'Six escape-room stories inside one mystery hotel at Symphony Mall. The homepage is the hotel lobby: visitors walk past the doors and pick the story they want to play.',
    points: [
      'A lobby you can explore, with a door for every room',
      'Six room stories, from horror to family comedy',
      'Booking, group visits and locations',
    ],
    builtWith: 'Next.js',
    plate: '/projects/traped-plate.webp',
    tall: '/projects/traped-tall.webp',
    tile: { bg: '#0B1017', fg: '#F4EFE6', accent: '#F0B648' },
    tileImage: '/projects/traped-desktop.webp',
  },
  {
    id: 'lily-eve',
    name: 'Lily Eve & Eucalyptus',
    kind: 'Flower and plant store',
    origin: 'VirtuProse',
    market: 'Kuwait',
    url: 'https://www.lilyeveco.com/',
    displayUrl: 'lilyeveco.com',
    summary:
      'One online store for two brands: Lily Eve sells flowers, Eucalyptus sells plants. Shoppers browse by brand or occasion and pay in Kuwaiti dinar.',
    points: ['Two brands sharing one catalogue and bag', 'English and Arabic storefront', 'Accounts and order tracking'],
    builtWith: 'Next.js',
    plate: '/projects/lily-eve-plate.webp',
    tall: '/projects/lily-eve-tall.webp',
    tile: { bg: '#F1D5CB', fg: '#3B2620', accent: '#7A4535' },
  },
  {
    id: 'trapped-inn',
    name: 'Trapped Inn',
    kind: 'Seven rooms in a mystery hotel',
    origin: 'VirtuProse',
    market: 'Kuwait',
    url: 'https://trapped-inn-seven.vercel.app/',
    displayUrl: 'trapped-inn-seven.vercel.app',
    summary:
      'A second escape-room site for the same client as Traped: seven rooms inside one mystery hotel, from a medieval castle to a military countdown. The homepage is the hotel lobby, and every door opens a story.',
    points: [
      'A lobby you can explore, with a door for each of the seven rooms',
      'A story page for every room, from Knight’s Castle to Decode',
      'Booking from every room, and a guide to how a game works',
    ],
    builtWith: 'Next.js',
    plate: '/projects/trapped-inn-plate.webp',
    tall: '/projects/trapped-inn-tall.webp',
    tile: { bg: '#17100C', fg: '#F4EFE6', accent: '#E3B75E' },
    tileImage: '/projects/trapped-inn-desktop.webp',
  },
  {
    id: 'orvia',
    name: 'ORVIA',
    kind: 'ERP for auto-parts businesses',
    origin: 'VirtuProse',
    market: 'Saudi Arabia',
    url: 'https://erp.virtuprose.com/dashboard',
    displayUrl: 'erp.virtuprose.com',
    summary:
      'A complete ERP for auto-parts traders: sales counters, purchasing, stock across branches and warehouses, cashboxes, customer and supplier accounts, HR, field sales and ZATCA e-invoicing, in Arabic and English.',
    points: [
      'A keyboard-first sales counter with F-key shortcuts',
      '17 built-in reports, from daily transactions to the balance sheet',
      'ZATCA e-invoicing with automatic daily sending',
    ],
    builtWith: 'Next.js',
    plate: '/projects/orvia-plate.webp',
    tall: '/projects/orvia-tall.webp',
    tile: { bg: '#0D3B2C', fg: '#EEF2EF', accent: '#4ADE9E' },
    tileImage: '/projects/orvia/03-reports-overview.webp',
    galleryAspect: '1552 / 771',
    gallery: [
      { src: '/projects/orvia/01-start.webp', label: 'Start screen' },
      { src: '/projects/orvia/02-pos.webp', label: 'Sales counter' },
      { src: '/projects/orvia/03-reports-overview.webp', label: 'Reports overview' },
      { src: '/projects/orvia/06-items.webp', label: 'Items and stock' },
      { src: '/projects/orvia/05-invoice-view.webp', label: 'Invoice' },
      { src: '/projects/orvia/07-einvoices.webp', label: 'ZATCA e-invoicing' },
      { src: '/projects/orvia/04-sales-list.webp', label: 'Sales list' },
      { src: '/projects/orvia/08-accounts.webp', label: 'Accounts' },
      { src: '/projects/orvia/10-cashbox.webp', label: 'Cashbox' },
      { src: '/projects/orvia/09-reports-catalog.webp', label: 'All reports' },
      { src: '/projects/orvia/11-hr.webp', label: 'HR' },
    ],
    modules: [
      {
        title: 'Sales counter',
        items: [
          'Sale, return and quotation screens run from F-key shortcuts',
          'Find items by code, barcode or name, and customers by phone or email',
          'Cash, card and credit payments, with 15% VAT worked out per line',
          'Hand-overs from another branch, back orders and follow-ups',
        ],
      },
      {
        title: 'Purchasing and stock',
        items: [
          'Purchase invoices and purchase returns',
          'Supplier price lists and availability',
          'Transfers between stores and stock adjustments',
          'Stock per store, with reserved quantities',
        ],
      },
      {
        title: 'Items',
        items: [
          'Retail, wholesale tiers and a minimum price for every item',
          'Average and last purchase cost',
          'Barcodes, units, Excel import and export, bulk price updates',
          'Item card and stock movement history',
        ],
      },
      {
        title: 'Finance',
        items: [
          'Cashboxes with receipts, payments and transfers',
          'Customer, supplier, salesman and partner accounts',
          'Statements, cheques, instalments and installment contracts',
          'Settling credit invoices and balances at any date',
        ],
      },
      {
        title: 'Reports',
        items: [
          'Daily transactions, sales analysis and purchases analysis',
          'VAT report, profit and loss, trial balance and balance sheet',
          'Stock movement, stock evaluation, year-end stock and serial search',
          'Sales team commission, quotation history and between-store balances',
        ],
      },
      {
        title: 'ZATCA e-invoicing',
        items: [
          'Sends unsent invoices to ZATCA every day at a set time',
          'Business invoices go out within a minute of the sale',
          'An invoice prints only after ZATCA approves it',
          'Sending log by day, branch and status',
        ],
      },
      {
        title: 'Field sales',
        items: [
          'Territories and sales representatives',
          'Shop locations pinned by reps, with approvals',
          'Alerts for the sales team',
        ],
      },
      {
        title: 'HR',
        items: [
          'Employee directory by branch',
          'Departments, jobs, attendance and leave',
          'Payroll',
        ],
      },
      {
        title: 'Administration',
        items: [
          'Retail, wholesale and warehouse stores with branches',
          'Users, roles, cashboxes and passwords',
          'Taxes, custom fields and document templates',
          'Arabic and English, with each company’s data kept separate',
        ],
      },
    ],
  },
  {
    id: 'choicemeal',
    name: 'Choice Meal',
    kind: 'Healthy meals and groceries, delivered',
    origin: 'VirtuProse',
    market: 'Kuwait',
    url: 'https://choicemeal.app/',
    displayUrl: 'choicemeal.app',
    summary:
      'A delivery platform for healthy eating across Kuwait. Customers pick a meal plan or fill a grocery basket, partner restaurants cook to the plan, drivers deliver on schedule, and one admin panel runs the business.',
    points: [
      'Meal plans for weight loss, everyday living and muscle gain, with the calories of every meal',
      'Groceries in the same app: produce, dairy, bakery, meat and pantry',
      'Customer app, restaurant flow, driver app and admin panel on one system',
    ],
    builtWith: 'HTML, CSS and JavaScript, with GSAP',
    plate: '/projects/choicemeal-plate.webp',
    tall: '/projects/choicemeal-tall.webp',
    tile: { bg: '#1D3B7C', fg: '#FFFFFF', accent: '#FF9E91' },
    tileImage: '/projects/choicemeal-desktop.webp',
    apps: {
      name: 'Choice Meal',
      icon: '/apps/choicemeal-icon.webp',
      shots: [1, 2, 3, 4, 5, 6].map((n) => `/apps/choicemeal-${n}.webp`),
      play: 'https://play.google.com/store/apps/details?id=com.intcore.choice&hl=en',
      appStore: 'https://apps.apple.com/kw/app/choice-meal/id6741517924',
      downloads: '1K+',
    },
    modules: [
      {
        title: 'Customer app',
        items: [
          'Pick a goal and a ready package, or build a custom plan',
          'Choose the meals for each day of the week ahead',
          'Calories and macros on every meal before you order',
          'Groceries in the same basket, and loyalty points on orders',
        ],
      },
      {
        title: 'Restaurant flow',
        items: [
          'Partner restaurants that specialise in healthy meals',
          'Each day’s orders, grouped by plan and delivery slot',
          'Menus and meal details kept up to date',
        ],
      },
      {
        title: 'Driver app',
        items: ['The day’s deliveries with addresses and time slots', 'Pickup and drop-off status as each order moves'],
      },
      {
        title: 'Admin panel',
        items: [
          'Plans, packages, prices and restaurants',
          'Customers, subscriptions and orders',
          'Grocery catalogue, drivers and delivery areas',
        ],
      },
      {
        title: 'Website',
        items: ['Meal plans, groceries and how it works', 'App Store and Google Play links, call and WhatsApp'],
      },
    ],
  },
  {
    id: 'maktob',
    name: 'Maktob Holding',
    kind: 'Investment office site',
    origin: 'VirtuProse',
    market: 'Kuwait',
    url: 'https://maktobholding.com/',
    displayUrl: 'maktobholding.com',
    summary:
      'A publishing site for a private investment office, with long articles on equities, commodities and the Kuwait Stock Exchange.',
    points: ['Articles in English and Arabic', 'Blog with category filters', 'Light and dark reading modes'],
    builtWith: 'Next.js',
    plate: '/projects/maktob-plate.webp',
    tall: '/projects/maktob-tall.webp',
    tile: { bg: '#0F1A2E', fg: '#F4F1EA', accent: '#D9B25F' },
  },
  {
    id: 'tekrio',
    name: 'Tekrio',
    kind: 'Marketplace for used phones',
    origin: 'Freelance',
    market: 'Karnataka, India',
    url: 'https://www.tekrio.in/',
    displayUrl: 'tekrio.in',
    summary:
      'Sellers describe a phone, verified buyers bid through partner stores, and the highest offer comes back with doorstep pickup.',
    points: ['A five-step selling flow', 'Offers from several verified buyers', 'Store, Vendor and Diagnostics apps on Google Play'],
    builtWith: 'HTML, CSS and JavaScript',
    plate: '/projects/tekrio-plate.webp',
    tall: '/projects/tekrio-tall.webp',
    tile: { bg: '#0C649D', fg: '#FFFFFF', accent: '#BDE8FF' },
  },
];

export const experience = [
  {
    company: 'VirtuProse',
    tag: 'Current',
    focus: 'Websites, online stores and ERP',
    work: 'ORVIA ERP, Choice Meal, Traped, Trapped Inn, Lily Eve & Eucalyptus, Maktob Holding',
  },
  {
    company: 'Nextaverse',
    tag: 'Flutter',
    focus: 'Quick commerce',
    work: 'Tingting, almost 12 connected apps',
  },
  {
    company: 'Cumin360',
    tag: 'Flutter',
    focus: 'Education',
    work: 'GrowonTeachers and GrowonStudents',
  },
  {
    company: 'Gloify',
    tag: 'Flutter',
    focus: 'Pay-and-earn app',
    work: 'Playzo',
  },
  {
    company: 'Kaizenque',
    tag: 'Flutter',
    focus: 'News',
    work: 'ThePeople Wire',
  },
  {
    company: 'Pqube',
    tag: 'Full stack',
    focus: 'City app',
    work: 'Udupi app, backend and frontend',
  },
  {
    company: 'Freelance',
    tag: 'Full stack',
    focus: 'Business, health and marketplace apps',
    work: 'OneSpa in 10 working days, BACK2BASICS, and Tekrio with its Store, Vendor and Diagnostics apps',
  },
];

export const projectStories: ProjectStory[] = [
  {
    id: 'growon',
    title: 'GrowOn Teacher and GrowOn Students',
    company: 'Cumin360',
    type: 'EdTech teacher and student apps',
    summary:
      'Two education apps that moved the teacher and student workflow online, covering attendance, homework, papers, results, parent communication, and privacy-aware student data access.',
    before:
      'Schools needed a cleaner way for students, teachers, and parents to stay connected without depending on scattered offline communication. Attendance, homework, papers, results, and parent contact all needed to live in one reliable digital flow.',
    challenge:
      'The Flutter challenge was keeping teacher and student experiences separate while sharing enough structure to move fast. Role-based screens, data visibility, and form-heavy academic flows had to stay clear and predictable.',
    solution:
      'At Cumin360, I shaped separate teacher and student app experiences with reusable Flutter patterns, clean screen structure, and privacy-aware data access so each role saw only the right actions and academic updates.',
    result:
      'The apps became a foundation for a more complete online school experience: teachers could manage academic communication and students could track their own attendance, homework, papers, and results.',
    stack: ['Flutter', 'Dart', 'Role-based UX', 'Privacy-aware data', 'Education workflow'],
    highlights: ['2 apps', 'Attendance', 'Homework', 'Results', 'Parent contact'],
    sceneLabel: 'Classroom to cloud',
    scale: '2 role-focused apps',
    apps: [
      {
        name: 'GrowOn Teacher',
        url: 'https://play.google.com/store/apps/details?id=com.thinkdigital.growonplus_teacher',
        icon: '/apps/growon-teacher-icon.webp',
        shots: ['/apps/growon-teacher-1.webp', '/apps/growon-teacher-2.webp', '/apps/growon-teacher-3.webp'],
        downloads: '5K+',
      },
      {
        name: 'GrowOn Students',
        url: 'https://play.google.com/store/apps/details?id=com.growon.student',
        icon: '/apps/growon-student-icon.webp',
        shots: ['/apps/growon-student-1.webp', '/apps/growon-student-2.webp', '/apps/growon-student-3.webp'],
        downloads: '10K+',
      },
    ],
    storyBeats: [
      {
        title: 'The school day was scattered',
        body: 'Imagine a principal asking one simple question: what happened with this student today? The answer was spread across attendance, homework, papers, results, and parent communication.',
      },
      {
        title: 'Teachers and students needed different doors',
        body: 'A teacher needed controls. A student needed clarity. Flutter helped shape two separate app experiences while keeping the product language familiar across both apps.',
      },
      {
        title: 'Privacy became part of the product',
        body: 'Student data could not be treated like normal app content. The flow had to show the right information to the right person without making the app feel difficult.',
      },
      {
        title: 'The result felt like one school system',
        body: 'The apps made academic updates easier to reach, so students could track progress and teachers could manage communication without depending on scattered offline follow-ups.',
      },
    ],
  },
  {
    id: 'playzo',
    title: 'Playzo',
    company: 'Gloify',
    type: 'Pay and earn app',
    summary:
      'A pay-and-earn product where I learned deeply from production app work, user flows, reward logic, and the discipline needed to ship user-facing mobile experiences.',
    before:
      'The app needed to make earning flows understandable to users while keeping the product engaging, predictable, and easy to move through on mobile.',
    challenge:
      'The Flutter challenge was balancing reward-style engagement with trust. Earning flows can easily feel confusing, so state changes, navigation, and feedback had to be readable from the first tap.',
    solution:
      'At Gloify, I learned how to structure Flutter screens around changing product requirements, keep user actions visible, and build flows that made the pay-and-earn journey feel simple instead of risky.',
    result:
      'The project sharpened my approach to real product delivery and helped shape the way I now think about Flutter architecture, product iteration, and user-first interactions.',
    stack: ['Flutter', 'Dart', 'Mobile UX', 'Reward flows', 'Product iteration'],
    highlights: ['Pay and earn', 'User flow learning', 'Production mindset', 'Mobile UX'],
    sceneLabel: 'Tap to earn',
    scale: 'Learning-heavy production product',
    storyBeats: [
      {
        title: 'The user needed trust before action',
        body: 'In a pay-and-earn app, users do not just tap for fun. They want to know what they are doing, what they earn, and whether the app is behaving honestly.',
      },
      {
        title: 'The screens had to explain the system',
        body: 'Flutter screens had to guide the user through reward actions with clear feedback, simple movement, and fewer confusing states.',
      },
      {
        title: 'Changing product ideas became the real test',
        body: 'Reward products change often. This project trained me to build in a way where screens and flows could adapt without turning the code into a mess.',
      },
      {
        title: 'It shaped how I build now',
        body: 'Playzo became a strong learning project for product thinking: clarity first, state management second, and user trust always visible in the interface.',
      },
    ],
  },
  {
    id: 'tingting',
    title: 'Tingting QuickCommerce Ecosystem',
    company: 'Nextaverse',
    type: 'QuickCommerce platform',
    summary:
      'One of the largest builds in my career: a QuickCommerce ecosystem covering the main customer app plus store, delivery, CRM, accounts, supervisor monitoring, and product/offer management apps.',
    before:
      'The business needed more than one customer app. Orders, delivery, stores, accounts, supervisors, product uploads, disabled products, festival offers, and live monitoring all had to work together without breaking the main shopping flow.',
    challenge:
      'The Flutter challenge was scale. Almost 12 connected apps meant repeated patterns could become messy fast, and every product or offer change needed to reflect correctly across the customer, store, delivery, CRM, and monitoring flows.',
    solution:
      'At Nextaverse, I worked across the connected QuickCommerce system with shared thinking around modules, state, API contracts, and role-specific interfaces so each app could serve its workflow without breaking the larger operation.',
    result:
      'This became the most complete platform-scale story in my portfolio: a multi-app operating system for QuickCommerce rather than a single isolated mobile app.',
    stack: ['Flutter', 'Dart', 'Multi-app architecture', 'CRM flows', 'Live monitoring'],
    highlights: ['12 apps', 'Store app', 'Delivery app', 'CRM', 'Live orders', 'Offers'],
    sceneLabel: 'Order to operation',
    supporting: {
      count: '10+',
      apps: ['Accounts', 'Store', 'Delivery', 'Live monitoring', 'Admin dashboard', 'Investors', 'Festival specials manager'],
    },
    scale: 'Almost 12 connected apps',
    apps: [
      {
        name: 'TingTing',
        url: 'https://play.google.com/store/apps/details?id=com.tingtingnow.app',
        icon: '/apps/tingting-icon.webp',
        shots: ['/apps/tingting-1.webp', '/apps/tingting-2.webp', '/apps/tingting-3.webp'],
        downloads: '10K+',
      },
    ],
    storyBeats: [
      {
        title: 'One order touched many teams',
        body: 'For a customer, it looked simple: place an order. Behind the scenes, stores, delivery, CRM, accounts, supervisors, products, and offers all had to move together.',
      },
      {
        title: 'The CTO problem was scale',
        body: 'Almost 12 apps meant one bad pattern could repeat everywhere. Flutter had to be organized with reusable thinking so each app stayed fast to build and easier to maintain.',
      },
      {
        title: 'Business changes could not break shopping',
        body: 'A festival offer, disabled product, uploaded item, or store-side change could affect the main customer app. The system needed clean flows between operations and the user interface.',
      },
      {
        title: 'The platform became the real product',
        body: 'The biggest win was not just one app. It became a connected QuickCommerce operating system where every role had a focused interface and the business could run in real time.',
      },
    ],
  },
  {
    id: 'pqube',
    title: 'Udupi App',
    company: 'Pqube',
    type: 'Full responsibility product build',
    summary:
      'An app for Udupi where I handled both backend responsibility and frontend design/build direction, though the product was not launched because of internal company reasons.',
    before:
      'The project needed one person to own the shape of the product across backend, frontend, and design execution, with enough structure to move from idea into a launchable app.',
    challenge:
      'The Flutter challenge was ownership under uncertainty. With backend and frontend decisions moving together, the app needed a structure that could absorb product changes without forcing the whole build to be rewritten.',
    solution:
      'I took responsibility for backend and frontend work, connecting product behavior, API design, Flutter screens, and implementation choices into one build path that stayed organized from idea to launch-ready execution.',
    result:
      'The app did not launch because of internal company reasons I was not informed about, but the work is still important because it shows end-to-end ownership across frontend, backend, and product design.',
    stack: ['Flutter', 'Backend ownership', 'Frontend design', 'Product build', 'End-to-end delivery'],
    highlights: ['Udupi app', 'Backend', 'Frontend', 'Design ownership', 'Not launched'],
    sceneLabel: 'Idea to build',
    scale: 'End-to-end responsibility',
    storyBeats: [
      {
        title: 'The project needed one clear owner',
        body: 'The business idea needed backend, frontend, and design decisions to move together. Without that ownership, the app could easily become half-planned and half-built.',
      },
      {
        title: 'Uncertainty had to be handled calmly',
        body: 'When product details are still changing, Flutter structure matters. Screens, APIs, and business logic had to stay flexible enough to absorb decisions later.',
      },
      {
        title: 'I connected the build pieces',
        body: 'I handled the product path across backend responsibility, frontend design, and app implementation so the project could move toward a launchable shape.',
      },
      {
        title: 'Even unlaunched work proved ownership',
        body: 'The app did not launch because of internal company reasons, but the build still shows that I can carry a product across design, code, backend, and execution.',
      },
    ],
  },
  {
    id: 'people-wire',
    title: 'ThePeople Wire',
    company: 'Kaizenque',
    type: 'News app',
    summary:
      'A news application built around reading, browsing, and consuming story updates in a clean mobile-first interface.',
    before:
      'A news product has to make content discovery fast while keeping the reading experience focused and comfortable on mobile screens.',
    challenge:
      'The Flutter challenge was content density. Feeds, story pages, loading states, and reading flows had to feel lightweight so users could move through news without the interface fighting for attention.',
    solution:
      'At Kaizenque, I worked on ThePeople Wire with a focus on clean Flutter layout structure, readable content hierarchy, and simple browsing patterns for fast updates and focused reading.',
    result:
      'The project added another content-heavy product type to my experience, strengthening my ability to build apps beyond commerce and internal operations.',
    stack: ['Flutter', 'Dart', 'News UX', 'Content feeds', 'Mobile interface'],
    highlights: ['News app', 'Reading flow', 'Content browsing', 'Mobile-first'],
    sceneLabel: 'Story to reader',
    scale: 'Content product',
    apps: [
      {
        name: 'The People Wire',
        url: 'https://play.google.com/store/apps/details?id=com.thepeoplewire.tpw',
        icon: '/apps/peoplewire-icon.webp',
        shots: ['/apps/peoplewire-1.webp', '/apps/peoplewire-2.webp', '/apps/peoplewire-3.webp'],
        downloads: '100+',
      },
    ],
    storyBeats: [
      {
        title: 'News has to feel instant',
        body: 'A reader opens a news app to find the latest story quickly. If the feed feels heavy or confusing, the user leaves before the content gets a chance.',
      },
      {
        title: 'The challenge was content density',
        body: 'Flutter layouts had to carry lists, detail pages, loading states, and reading screens while keeping the interface calm and readable.',
      },
      {
        title: 'The product needed focus',
        body: 'I worked around clear browsing patterns and content hierarchy so users could move from feed to story without friction.',
      },
      {
        title: 'It added a new product type',
        body: 'ThePeople Wire strengthened my experience with content-heavy apps, showing that I can build beyond commerce, operations, and internal tools.',
      },
    ],
  },
  {
    id: 'onespa',
    title: 'OneSpa Management System',
    company: 'Freelance',
    type: 'Spa business management platform',
    summary:
      'A production-grade internal business management system for handling multiple spas from one app, covering onboarding, leads, entries, customers, analytics, sales, memberships, and role-based operations.',
    before:
      'The business was dealing with paper-heavy operations: misplaced records, lost papers, manual calculations, and difficulty checking what happened on a previous date.',
    challenge:
      'The Flutter challenge was speed plus complexity. In 10 working days, the app still needed role-based access, multi-spa operations, lead tracking, sales, memberships, analytics, and reliable data entry without feeling rushed.',
    solution:
      'I built the system across design, Flutter frontend, backend, server setup, and support. The app replaced paper workflows with searchable records, role-based screens, customer history, analytics, and date-wise business tracking.',
    result:
      'The complete production-grade application was built in 10 working days, turning paper-based spa operations into searchable, role-based software with better tracking and calculation support.',
    stack: ['Flutter', 'Node.js', 'Express.js', 'MongoDB', 'Role-based access', 'Server setup'],
    highlights: ['10 working days', 'Multi-spa', 'Leads', 'Entries', 'Analytics', 'Roles'],
    sceneLabel: 'Paper to platform',
    scale: 'Production-grade internal platform',
    platform: 'Windows desktop app',
    gallery: [
      { src: '/projects/onespa/01-dashboard.webp', label: 'All spas', group: 'Admin' },
      { src: '/projects/onespa/04-entries.webp', label: 'Spa entries', group: 'Admin' },
      { src: '/projects/onespa/02-customers.webp', label: 'Customers', group: 'Admin' },
      { src: '/projects/onespa/05-reports.webp', label: 'Reports', group: 'Admin' },
      { src: '/projects/onespa/03-spas.webp', label: 'Staff', group: 'Admin' },
      { src: '/projects/onespa/06-manager-home.webp', label: 'Front desk', group: 'Manager' },
      { src: '/projects/onespa/07-manager-analytics.webp', label: 'Analytics', group: 'Manager' },
    ],
    modules: [
      {
        title: 'Admin, for the owner',
        items: [
          'Revenue and entries for all seven spas today, this week or this month',
          'Each spa’s staff and roles, entries, setup, monthly targets and marketing',
          '8,000+ customer profiles with visit history, total paid, packages and payment split',
          'Reports on collection, packages, UPI, card and cash, and lead sources, exported to Excel',
        ],
      },
      {
        title: 'Manager, for each spa',
        items: [
          'Today’s collection by card, cash and UPI, entries and room occupancy',
          'Every visit with its therapist, room, service, payment and lead source',
          'Leads with source, status and follow-up',
          'Counter charges and new customers from the front desk',
          'Analytics for the manager’s own spa',
        ],
      },
    ],
    storyBeats: [
      {
        title: 'The business was losing time on paper',
        body: 'Managers were dealing with misplaced records, lost papers, manual calculations, and the question every business asks: what exactly happened on this date?',
      },
      {
        title: 'The timeline was the pressure',
        body: 'The challenge was building a serious system in 10 working days. Flutter had to move fast, but the app still needed roles, leads, customers, analytics, memberships, and sales flows.',
      },
      {
        title: 'Software replaced the daily confusion',
        body: 'I built the design, Flutter frontend, backend, server setup, and support so each role could enter, search, track, and understand business activity from one place.',
      },
      {
        title: 'The result was operational control',
        body: 'The spa team moved from paper dependency to a production-grade internal platform with clearer records, better calculations, and easier day-to-day management.',
      },
    ],
  },
  {
    id: 'tekrio-apps',
    title: 'Tekrio Store, Vendor and Diagnostics',
    company: 'Tekrio',
    type: 'Trade-in apps for stores and vendors',
    summary:
      'Three Android apps behind the Tekrio marketplace: stores capture trade-ins and confirm pickups, vendors send quotes, and Diagnostics checks a phone and hands the store a QR report.',
    before:
      'The tekrio.in site brings sellers in, but the trade-in itself happens at a partner store, with a vendor quoting on the device. Store staff and vendors needed their own tools for that part.',
    challenge:
      'Three apps for three roles had to share one trade-in record: the store starts it, Diagnostics checks the phone, the vendor quotes, and everyone sees the same status through to pickup.',
    solution:
      'Store handles trade-ins, quotes, pickups and reward points at the branch. Vendor receives live trade-ins, submits a final quote and confirms collection with a six-digit code. Diagnostics runs guided checks on the screen, cameras, audio, sensors and battery, then produces a QR report for the Store app.',
    result:
      'Stores, vendors and the device check now run through one flow from the first offer to handover, and all three apps are live on Google Play.',
    stack: ['Flutter', 'Dart', 'Role-based apps', 'QR reports', 'Device diagnostics'],
    highlights: ['3 apps', 'Store', 'Vendor', 'Diagnostics', 'QR report'],
    sceneLabel: 'Trade-in, start to pickup',
    scale: '3 connected apps',
    apps: [
      {
        name: 'Tekrio Store',
        url: 'https://play.google.com/store/apps/details?id=com.tekrio.storemanager',
        icon: '/apps/tekrio-store-icon.webp',
        shots: ['/apps/tekrio-store-1.webp', '/apps/tekrio-store-2.webp', '/apps/tekrio-store-3.webp'],
      },
      {
        name: 'Tekrio Vendor',
        url: 'https://play.google.com/store/apps/details?id=com.tekrio.vendor',
        icon: '/apps/tekrio-vendor-icon.webp',
        shots: ['/apps/tekrio-vendor-1.webp', '/apps/tekrio-vendor-2.webp', '/apps/tekrio-vendor-3.webp'],
      },
      {
        name: 'Tekrio Diagnostics',
        url: 'https://play.google.com/store/apps/details?id=com.tekrio.diagnostics',
        icon: '/apps/tekrio-diagnostics-icon.webp',
        shots: ['/apps/tekrio-diagnostics-1.webp', '/apps/tekrio-diagnostics-2.webp', '/apps/tekrio-diagnostics-3.webp'],
      },
    ],
    storyBeats: [],
  },
  {
    id: 'back2basics',
    title: 'BACK2BASICS',
    company: 'Client project',
    type: 'Health coaching app',
    summary:
      'A health coaching app that tracks activity, nutrition, hydration, sleep and energy, built around steady habits instead of quick fixes.',
    before:
      'The client coaches people on long-term health habits and needed one app where clients log their day and see their progress.',
    challenge:
      'Daily tracking only works when logging is quick. Activity, food, water, sleep and energy each needed a simple entry and a clear view of the trend.',
    solution:
      'I built the Flutter app with a place for each habit, quick daily logging and progress views, and published it on Google Play.',
    result: 'Clients log their habits in one app and follow their progress over time. It has passed 500 downloads.',
    stack: ['Flutter', 'Dart', 'Habit tracking', 'Health data', 'Play Store release'],
    highlights: ['Activity', 'Nutrition', 'Hydration', 'Sleep', 'Energy'],
    sceneLabel: 'Habits over quick fixes',
    scale: 'Consumer health app',
    apps: [
      {
        name: 'BACK2BASICS',
        url: 'https://play.google.com/store/apps/details?id=com.mycompany.back2basics',
        icon: '/apps/back2basics-icon.webp',
        shots: ['/apps/back2basics-1.webp', '/apps/back2basics-2.webp', '/apps/back2basics-3.webp'],
        downloads: '500+',
      },
    ],
    storyBeats: [],
  },
];
