import { PrismaClient, VehicleType } from '@prisma/client';

const prisma = new PrismaClient();

interface SeedBrand {
  name: string;
  slug: string;
  vehicleTypes: VehicleType[];
  models: Array<{ name: string; vehicleType: VehicleType }>;
}

const CATALOG_SEED: SeedBrand[] = [
  {
    name: 'Toyota',
    slug: 'toyota',
    vehicleTypes: [VehicleType.CAR],
    models: [
      { name: 'Corolla', vehicleType: VehicleType.CAR },
      { name: 'Camry', vehicleType: VehicleType.CAR },
      { name: 'RAV4', vehicleType: VehicleType.CAR },
      { name: 'Fortuner', vehicleType: VehicleType.CAR },
      { name: 'Hilux', vehicleType: VehicleType.CAR },
    ],
  },
  {
    name: 'Honda',
    slug: 'honda',
    vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
    models: [
      { name: 'Civic', vehicleType: VehicleType.CAR },
      { name: 'Accord', vehicleType: VehicleType.CAR },
      { name: 'CR-V', vehicleType: VehicleType.CAR },
      { name: 'City', vehicleType: VehicleType.CAR },
      { name: 'CB350', vehicleType: VehicleType.BIKE },
      { name: 'CBR650R', vehicleType: VehicleType.BIKE },
      { name: 'Activa', vehicleType: VehicleType.BIKE },
    ],
  },
  {
    name: 'Hyundai',
    slug: 'hyundai',
    vehicleTypes: [VehicleType.CAR],
    models: [
      { name: 'Elantra', vehicleType: VehicleType.CAR },
      { name: 'Tucson', vehicleType: VehicleType.CAR },
      { name: 'Creta', vehicleType: VehicleType.CAR },
      { name: 'i20', vehicleType: VehicleType.CAR },
    ],
  },
  {
    name: 'Ford',
    slug: 'ford',
    vehicleTypes: [VehicleType.CAR],
    models: [
      { name: 'Mustang', vehicleType: VehicleType.CAR },
      { name: 'F-150', vehicleType: VehicleType.CAR },
      { name: 'Focus', vehicleType: VehicleType.CAR },
      { name: 'Explorer', vehicleType: VehicleType.CAR },
    ],
  },
  {
    name: 'BMW',
    slug: 'bmw',
    vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
    models: [
      { name: '3 Series', vehicleType: VehicleType.CAR },
      { name: '5 Series', vehicleType: VehicleType.CAR },
      { name: 'X5', vehicleType: VehicleType.CAR },
      { name: 'G 310 R', vehicleType: VehicleType.BIKE },
      { name: 'S 1000 RR', vehicleType: VehicleType.BIKE },
      { name: 'R 1250 GS', vehicleType: VehicleType.BIKE },
    ],
  },
  {
    name: 'Suzuki',
    slug: 'suzuki',
    vehicleTypes: [VehicleType.CAR, VehicleType.BIKE],
    models: [
      { name: 'Swift', vehicleType: VehicleType.CAR },
      { name: 'Jimny', vehicleType: VehicleType.CAR },
      { name: 'Gixxer', vehicleType: VehicleType.BIKE },
      { name: 'GSX-R1000', vehicleType: VehicleType.BIKE },
      { name: 'Access 125', vehicleType: VehicleType.BIKE },
    ],
  },
  {
    name: 'Yamaha',
    slug: 'yamaha',
    vehicleTypes: [VehicleType.BIKE],
    models: [
      { name: 'MT-15', vehicleType: VehicleType.BIKE },
      { name: 'R15', vehicleType: VehicleType.BIKE },
      { name: 'FZ-S', vehicleType: VehicleType.BIKE },
      { name: 'MT-07', vehicleType: VehicleType.BIKE },
      { name: 'YZF-R1', vehicleType: VehicleType.BIKE },
    ],
  },
  {
    name: 'Royal Enfield',
    slug: 'royal-enfield',
    vehicleTypes: [VehicleType.BIKE],
    models: [
      { name: 'Classic 350', vehicleType: VehicleType.BIKE },
      { name: 'Hunter 350', vehicleType: VehicleType.BIKE },
      { name: 'Meteor 350', vehicleType: VehicleType.BIKE },
      { name: 'Himalayan 450', vehicleType: VehicleType.BIKE },
      { name: 'Interceptor 650', vehicleType: VehicleType.BIKE },
    ],
  },
  {
    name: 'Kawasaki',
    slug: 'kawasaki',
    vehicleTypes: [VehicleType.BIKE],
    models: [
      { name: 'Ninja 300', vehicleType: VehicleType.BIKE },
      { name: 'Ninja 650', vehicleType: VehicleType.BIKE },
      { name: 'Z900', vehicleType: VehicleType.BIKE },
    ],
  },
  {
    name: 'KTM',
    slug: 'ktm',
    vehicleTypes: [VehicleType.BIKE],
    models: [
      { name: 'Duke 200', vehicleType: VehicleType.BIKE },
      { name: 'Duke 390', vehicleType: VehicleType.BIKE },
      { name: 'RC 390', vehicleType: VehicleType.BIKE },
      { name: '390 Adventure', vehicleType: VehicleType.BIKE },
    ],
  },
];

async function main(): Promise<void> {
  for (const brandData of CATALOG_SEED) {
    const brand = await prisma.vehicleBrand.upsert({
      where: { slug: brandData.slug },
      update: {
        name: brandData.name,
        vehicleTypes: brandData.vehicleTypes,
        isActive: true,
      },
      create: {
        name: brandData.name,
        slug: brandData.slug,
        vehicleTypes: brandData.vehicleTypes,
        isActive: true,
      },
    });

    for (const modelData of brandData.models) {
      await prisma.vehicleModel.upsert({
        where: {
          brandId_name_vehicleType: {
            brandId: brand.id,
            name: modelData.name,
            vehicleType: modelData.vehicleType,
          },
        },
        update: {
          isActive: true,
        },
        create: {
          brandId: brand.id,
          name: modelData.name,
          vehicleType: modelData.vehicleType,
          isActive: true,
        },
      });
    }
  }
}

main()
  .catch((error: unknown) => {
    console.error('Failed to seed vehicle catalog:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

