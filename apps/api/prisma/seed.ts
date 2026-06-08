import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

/**
 * Seed the database with sample data for development.
 * Run: npm run seed -w @naftoon/api
 */
async function main() {
  console.log('Seeding database...');

  // ============================================================
  // 1. USERS
  // ============================================================
  const passwordHash = await bcrypt.hash('Admin@1234', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@naftoon.com' },
    update: {},
    create: {
      email: 'admin@naftoon.com',
      passwordHash,
      role: 'SUPER_ADMIN',
      firstName: 'Admin',
      lastName: 'Naftoon',
      isActive: true,
      emailVerified: true,
    },
  });

  const editor = await prisma.user.upsert({
    where: { email: 'editor@naftoon.com' },
    update: {},
    create: {
      email: 'editor@naftoon.com',
      passwordHash,
      role: 'EDITOR',
      firstName: 'Content',
      lastName: 'Editor',
      isActive: true,
      emailVerified: true,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: 'user@naftoon.com' },
    update: {},
    create: {
      email: 'user@naftoon.com',
      passwordHash: await bcrypt.hash('User@1234', 12),
      role: 'USER',
      firstName: 'Test',
      lastName: 'User',
      isActive: true,
      emailVerified: true,
    },
  });

  console.log(`  Users: ${admin.email}, ${editor.email}, ${user.email}`);

  // ============================================================
  // 2. PRODUCTS
  // ============================================================
  const products = await Promise.all([
    prisma.product.upsert({
      where: { slug: 'brent-crude-oil' },
      update: {},
      create: {
        name: 'Brent Crude Oil',
        slug: 'brent-crude-oil',
        description: 'Brent Crude is a major trading classification of sweet light crude oil that serves as one of the two main benchmark prices for purchases of oil worldwide.',
        shortDescription: 'Light sweet crude oil benchmark from the North Sea',
        category: 'CRUDE_OIL',
        grade: 'Light Sweet',
        specifications: { density: '835 kg/m3', sulfur: '0.37%', API: '38.06' },
        certifications: ['ISO 8217'],
        packaging: { types: ['Pipeline', 'Tanker'], sizes: ['Bulk'] },
        regionalAvailability: ['Europe', 'Middle East', 'Asia'],
        images: [],
        isActive: true,
      },
    }),
    prisma.product.upsert({
      where: { slug: 'high-density-polyethylene' },
      update: {},
      create: {
        name: 'High-Density Polyethylene (HDPE)',
        slug: 'high-density-polyethylene',
        description: 'HDPE is a thermoplastic polymer produced from ethylene monomer. Known for its high strength-to-density ratio, it is used in production of corrosion-resistant piping, geomembranes, and plastic lumber.',
        shortDescription: 'Versatile thermoplastic polymer for industrial applications',
        category: 'PETROCHEMICALS',
        grade: 'Film Grade',
        specifications: { density: '0.93-0.97 g/cm3', meltIndex: '0.05-25 g/10min', tensileStrength: '26-33 MPa' },
        certifications: ['ISO 9001', 'ISO 14001'],
        packaging: { types: ['Bag', 'Container'], sizes: ['25kg', '500kg', '1000kg'] },
        regionalAvailability: ['Middle East', 'Asia', 'Africa'],
        images: [],
        isActive: true,
      },
    }),
    prisma.product.upsert({
      where: { slug: 'premium-engine-oil-10w40' },
      update: {},
      create: {
        name: 'Premium Engine Oil 10W-40',
        slug: 'premium-engine-oil-10w40',
        description: 'High-performance semi-synthetic engine oil designed for modern gasoline and diesel engines. Provides excellent protection against wear, deposits, and sludge formation.',
        shortDescription: 'Semi-synthetic engine oil for modern vehicles',
        category: 'LUBRICANTS',
        grade: '10W-40',
        specifications: { viscosity: '10W-40', flashPoint: '220°C', pourPoint: '-33°C', TBN: '10.5 mgKOH/g' },
        certifications: ['API SN', 'ACEA A3/B4', 'ISO 9001'],
        packaging: { types: ['Can', 'Barrel', 'IBC'], sizes: ['1L', '4L', '20L', '200L'] },
        regionalAvailability: ['Middle East', 'Africa', 'Central Asia'],
        images: [],
        isActive: true,
      },
    }),
    prisma.product.upsert({
      where: { slug: 'euro5-diesel-fuel' },
      update: {},
      create: {
        name: 'Euro 5 Diesel Fuel',
        slug: 'euro5-diesel-fuel',
        description: 'Ultra-low sulfur diesel fuel meeting Euro 5 emission standards. Suitable for use in all modern diesel engines with or without particulate filters.',
        shortDescription: 'Ultra-low sulfur diesel for modern engines',
        category: 'FUELS',
        grade: 'Euro 5',
        specifications: { sulfur: '<10 ppm', cetane: '>51', density: '820-845 kg/m3' },
        certifications: ['EN 590', 'ISO 8217'],
        packaging: { types: ['Tanker', 'Pipeline'], sizes: ['Bulk'] },
        regionalAvailability: ['Middle East', 'Europe'],
        images: [],
        isActive: true,
      },
    }),
    prisma.product.upsert({
      where: { slug: 'bitumen-6070' },
      update: {},
      create: {
        name: 'Bitumen 60/70',
        slug: 'bitumen-6070',
        description: 'Standard grade penetration bitumen widely used in road construction, waterproofing, and insulation applications. Produced from vacuum residue of crude oil distillation.',
        shortDescription: 'Standard penetration grade bitumen for road construction',
        category: 'SPECIALTIES',
        grade: '60/70',
        specifications: { penetration: '60-70 dmm', softeningPoint: '49-56°C', ductility: '>100cm' },
        certifications: ['ASTM D946', 'EN 12591'],
        packaging: { types: ['Drum', 'Bulk', 'Bag'], sizes: ['150kg', '180kg', 'Bulk'] },
        regionalAvailability: ['Middle East', 'Africa', 'South Asia'],
        images: [],
        isActive: true,
      },
    }),
  ]);

  console.log(`  Products: ${products.length} created`);

  // ============================================================
  // 3. SERVICES
  // ============================================================
  const services = await Promise.all([
    prisma.service.upsert({
      where: { slug: 'supply-chain-logistics' },
      update: {},
      create: {
        name: 'Supply Chain & Logistics',
        slug: 'supply-chain-logistics',
        description: 'End-to-end supply chain management for oil and petrochemical products. We handle transportation, storage, customs clearance, and last-mile delivery across the globe.',
        shortDescription: 'Global supply chain management for energy products',
        category: 'SUPPLY_CHAIN_LOGISTICS',
        serviceAreas: [
          { name: 'Tehran', lat: 35.6892, lng: 51.3890 },
          { name: 'Dubai', lat: 25.2048, lng: 55.2708 },
          { name: 'Istanbul', lat: 41.0082, lng: 28.9784 },
        ],
        processFlow: [
          { step: 1, title: 'Consultation', description: 'Understanding your logistics needs and requirements' },
          { step: 2, title: 'Route Planning', description: 'Optimizing transportation routes and modes' },
          { step: 3, title: 'Execution', description: 'Coordinating shipments with real-time tracking' },
          { step: 4, title: 'Delivery', description: 'Safe and timely delivery to destination' },
        ],
        isActive: true,
      },
    }),
    prisma.service.upsert({
      where: { slug: 'technical-consulting' },
      update: {},
      create: {
        name: 'Technical Consulting',
        slug: 'technical-consulting',
        description: 'Expert technical consulting services for refinery operations, product quality, process optimization, and compliance with international standards.',
        shortDescription: 'Expert consulting for refinery and petrochemical operations',
        category: 'TECHNICAL_CONSULTING',
        serviceAreas: [
          { name: 'Tehran', lat: 35.6892, lng: 51.3890 },
          { name: 'Riyadh', lat: 24.7136, lng: 46.6753 },
        ],
        isActive: true,
      },
    }),
    prisma.service.upsert({
      where: { slug: 'quality-testing' },
      update: {},
      create: {
        name: 'Quality Testing & Certification',
        slug: 'quality-testing',
        description: 'Comprehensive laboratory testing and quality certification services for petroleum products. Accredited testing according to ASTM, ISO, and IP standards.',
        shortDescription: 'Accredited lab testing for petroleum products',
        category: 'QUALITY_TESTING',
        serviceAreas: [
          { name: 'Tehran', lat: 35.6892, lng: 51.3890 },
        ],
        isActive: true,
      },
    }),
  ]);

  console.log(`  Services: ${services.length} created`);

  // ============================================================
  // 4. CASE STUDIES
  // ============================================================
  await prisma.caseStudy.createMany({
    skipDuplicates: true,
    data: [
      {
        serviceId: services[0].id,
        title: 'Petrochemical Transport to East Africa',
        description: 'Managed the logistics of 50,000 MT of polyethylene from Bandar Abbas to Mombasa, reducing transit time by 15%.',
        results: '15% reduction in transit time, $2M cost savings',
        clientName: 'East Africa Plastics Corp',
        sortOrder: 1,
      },
      {
        serviceId: services[0].id,
        title: 'Crude Oil Pipeline Optimization',
        description: 'Redesigned pipeline scheduling for a major Middle Eastern crude oil network, increasing throughput by 12%.',
        results: '12% throughput increase, zero safety incidents',
        clientName: 'National Oil Company',
        sortOrder: 2,
      },
    ],
  });

  console.log('  Case studies: 2 created');

  // ============================================================
  // 5. ARTICLES
  // ============================================================
  await Promise.all([
    prisma.article.upsert({
      where: { slug: 'global-oil-market-outlook-2026' },
      update: {},
      create: {
        title: 'Global Oil Market Outlook 2026',
        slug: 'global-oil-market-outlook-2026',
        content: '<h2>Market Overview</h2><p>The global oil market continues to evolve with shifting demand patterns, OPEC+ production policies, and the accelerating energy transition. In this comprehensive analysis, we examine key trends shaping the market in 2026.</p><h3>Key Findings</h3><ul><li>Global oil demand projected at 104.2 million barrels per day</li><li>Non-OPEC supply growth led by Americas and Asia-Pacific</li><li>Refining margins expected to moderate from 2025 highs</li></ul>',
        excerpt: 'Comprehensive analysis of global oil market trends, demand projections, and supply dynamics for 2026.',
        category: 'CLIMATE_ENERGY',
        tags: ['oil market', 'OPEC', 'energy transition'],
        isExclusive: false,
        status: 'PUBLISHED',
        publishedAt: new Date('2026-01-15'),
        authorId: editor.id,
      },
    }),
    prisma.article.upsert({
      where: { slug: 'petrochemical-industry-digital-transformation' },
      update: {},
      create: {
        title: 'Digital Transformation in Petrochemical Industry',
        slug: 'petrochemical-industry-digital-transformation',
        content: '<h2>The Digital Revolution</h2><p>Petrochemical companies are increasingly adopting digital technologies to improve operational efficiency, reduce costs, and enhance safety. From AI-driven predictive maintenance to IoT sensor networks, the industry is undergoing a significant transformation.</p>',
        excerpt: 'How AI, IoT, and digital twins are reshaping petrochemical manufacturing and operations.',
        category: 'ARTICLES',
        tags: ['digital transformation', 'AI', 'IoT', 'petrochemicals'],
        isExclusive: true,
        status: 'PUBLISHED',
        publishedAt: new Date('2026-02-01'),
        authorId: editor.id,
      },
    }),
    prisma.article.upsert({
      where: { slug: 'ceo-speech-energy-summit-2026' },
      update: {},
      create: {
        title: 'CEO Keynote at Middle East Energy Summit 2026',
        slug: 'ceo-speech-energy-summit-2026',
        content: '<h2>Building Bridges in the Energy Transition</h2><p>It is my honor to address this distinguished gathering at the Middle East Energy Summit. Today, I want to share our vision for how traditional energy companies can play a pivotal role in the energy transition while continuing to meet the world\'s growing energy needs.</p>',
        excerpt: 'Full text of the CEO\'s keynote address at the Middle East Energy Summit on energy transition strategies.',
        category: 'SPEECHES',
        tags: ['energy summit', 'CEO', 'energy transition'],
        isExclusive: false,
        status: 'PUBLISHED',
        publishedAt: new Date('2026-02-10'),
        authorId: admin.id,
      },
    }),
  ]);

  console.log('  Articles: 3 created');

  // ============================================================
  // 6. PRICING DATA
  // ============================================================
  const now = new Date();
  const pricingData = [];

  // Generate 30 days of daily price data for 3 products
  const priceConfigs = [
    { code: 'BRENT', name: 'Brent Crude Oil', basePrice: 78.5, unit: 'per barrel', productId: products[0].id },
    { code: 'HDPE', name: 'HDPE Film Grade', basePrice: 1250, unit: 'per ton', productId: products[1].id },
    { code: 'BITUMEN', name: 'Bitumen 60/70', basePrice: 380, unit: 'per ton', productId: products[4].id },
  ];

  for (const config of priceConfigs) {
    for (let i = 30; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(12, 0, 0, 0);

      // Random price fluctuation (+/- 3%)
      const fluctuation = 1 + (Math.random() - 0.5) * 0.06;
      const price = Number((config.basePrice * fluctuation).toFixed(4));
      const prevPrice = i < 30 ? Number((config.basePrice * (1 + (Math.random() - 0.5) * 0.06)).toFixed(4)) : null;

      pricingData.push({
        productId: config.productId,
        productCode: config.code,
        productName: config.name,
        price,
        prevPrice,
        currency: 'USD',
        unit: config.unit,
        source: 'mock',
        isExclusive: i < 7, // Last 7 days are exclusive
        timestamp: date,
      });
    }
  }

  await prisma.priceData.createMany({ data: pricingData, skipDuplicates: true });
  console.log(`  Pricing data: ${pricingData.length} records created`);

  // ============================================================
  // 7. PRICE SOURCE
  // ============================================================
  await prisma.priceSource.upsert({
    where: { name: 'mock' },
    update: {},
    create: {
      name: 'mock',
      displayName: 'Mock Data Provider',
      isActive: true,
      syncInterval: 300,
    },
  });

  console.log('  Price source: mock provider created');

  // ============================================================
  // 8. TEAM MEMBERS
  // ============================================================
  await prisma.teamMember.createMany({
    skipDuplicates: true,
    data: [
      { name: 'Ahmad Rezaei', title: 'Chief Executive Officer', bio: 'Over 25 years of experience in the oil and petrochemical industry.', sortOrder: 1, isActive: true },
      { name: 'Sara Mohammadi', title: 'Chief Operating Officer', bio: 'Expert in supply chain management and operations optimization.', sortOrder: 2, isActive: true },
      { name: 'Reza Ahmadi', title: 'VP of Sales', bio: 'Leading international sales strategy across Middle East and Asia.', sortOrder: 3, isActive: true },
      { name: 'Maryam Hosseini', title: 'Head of Technical Services', bio: 'PhD in Chemical Engineering, specializing in refinery optimization.', sortOrder: 4, isActive: true },
    ],
  });

  console.log('  Team members: 4 created');

  // ============================================================
  // 9. FAQ
  // ============================================================
  await prisma.fAQ.createMany({
    skipDuplicates: true,
    data: [
      { question: 'What products does Naftoon offer?', answer: 'Naftoon offers a comprehensive range of oil and petrochemical products including crude oil, petrochemicals (HDPE, LDPE, PP), lubricants, fuels, and specialty products like bitumen.', category: 'general', sortOrder: 1 },
      { question: 'How can I request a quote?', answer: 'You can request a quote by visiting any product page and clicking the "Request Quote" button, or by filling out the inquiry form on our Contact page.', category: 'products', sortOrder: 2 },
      { question: 'What are the subscription plans?', answer: 'We offer Monthly, Yearly, and Enterprise subscription plans that give you access to real-time pricing data, historical charts, and exclusive market analysis.', category: 'pricing', sortOrder: 3 },
      { question: 'How often is pricing data updated?', answer: 'Pricing data is updated in real-time during market hours, sourced from major pricing agencies including Platts and Argus.', category: 'pricing', sortOrder: 4 },
      { question: 'Do you ship internationally?', answer: 'Yes, Naftoon provides global logistics and supply chain services. We ship to over 40 countries across the Middle East, Asia, Africa, and Europe.', category: 'services', sortOrder: 5 },
    ],
  });

  console.log('  FAQ: 5 items created');

  // ============================================================
  // 10. OFFICE LOCATIONS
  // ============================================================
  await prisma.officeLocation.createMany({
    skipDuplicates: true,
    data: [
      { name: 'Tehran Headquarters', address: 'No. 45, Vali-e-Asr Ave', city: 'Tehran', country: 'Iran', latitude: 35.6892, longitude: 51.3890, phone: '+98 21 1234 5678', email: 'info@naftoon.com', isHQ: true, sortOrder: 1 },
      { name: 'Dubai Office', address: 'Jumeirah Lake Towers, Cluster Y', city: 'Dubai', country: 'UAE', latitude: 25.2048, longitude: 55.2708, phone: '+971 4 123 4567', email: 'dubai@naftoon.com', isHQ: false, sortOrder: 2 },
      { name: 'Istanbul Office', address: 'Maslak Mahallesi, Buyukdere Cad', city: 'Istanbul', country: 'Turkey', latitude: 41.0082, longitude: 28.9784, phone: '+90 212 123 4567', email: 'istanbul@naftoon.com', isHQ: false, sortOrder: 3 },
    ],
  });

  console.log('  Office locations: 3 created');

  // ============================================================
  // 11. TESTIMONIALS
  // ============================================================
  await prisma.testimonial.createMany({
    skipDuplicates: true,
    data: [
      { serviceId: services[0].id, clientName: 'Mohammed Al-Rashid', clientTitle: 'Procurement Director', company: 'Gulf Petrochemicals FZE', content: 'Naftoon has been an exceptional logistics partner. Their ability to manage complex multi-modal shipments across the region is unmatched.', rating: 5, sortOrder: 1 },
      { serviceId: services[1].id, clientName: 'Dr. Elena Petrova', clientTitle: 'Plant Manager', company: 'EuroChem Industries', content: 'The technical consulting team at Naftoon helped us optimize our refinery processes, resulting in significant cost savings and improved product quality.', rating: 5, sortOrder: 2 },
    ],
  });

  console.log('  Testimonials: 2 created');

  // ============================================================
  // 12. PAGES (CMS)
  // ============================================================
  await prisma.page.createMany({
    skipDuplicates: true,
    data: [
      { title: 'Home', slug: 'home', content: { hero: { title: 'Naftoon', subtitle: 'Leading the way in oil & petrochemicals' } }, metaTitle: 'Naftoon — Oil & Petrochemical Solutions', metaDescription: 'Naftoon is a leading provider of oil and petrochemical products, services, and market intelligence.', isPublished: true },
      { title: 'About Us', slug: 'about', content: { mission: 'To be the most trusted partner in the global energy supply chain.', vision: 'A sustainable energy future powered by innovation and integrity.' }, metaTitle: 'About Naftoon', isPublished: true },
      { title: 'Contact', slug: 'contact', content: { title: 'Get in Touch', description: 'We are here to help with your oil and petrochemical needs.' }, metaTitle: 'Contact Naftoon', isPublished: true },
    ],
  });

  console.log('  Pages: 3 created');

  // ============================================================
  // 13. SITE SETTINGS
  // ============================================================
  const settings = [
    { key: 'site_name', value: 'Naftoon', group: 'general' },
    { key: 'site_description', value: 'Oil & Petrochemical Solutions', group: 'general' },
    { key: 'contact_email', value: 'info@naftoon.com', group: 'general' },
    { key: 'contact_phone', value: '+98 21 1234 5678', group: 'general' },
    { key: 'default_currency', value: 'USD', group: 'pricing' },
    { key: 'pricing_cache_ttl', value: 300, group: 'pricing' },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, group: s.group },
      create: { key: s.key, value: s.value, group: s.group },
    });
  }

  console.log('  Site settings: 6 created');

  console.log('\nSeed completed successfully!');
  console.log('---');
  console.log('Default accounts:');
  console.log('  Admin:  admin@naftoon.com / Admin@1234');
  console.log('  Editor: editor@naftoon.com / Admin@1234');
  console.log('  User:   user@naftoon.com / User@1234');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
