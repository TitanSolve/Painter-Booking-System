import { sequelize, User, Availability } from "./models/index.js";

const arg = process.argv[2];

async function seed() {
  const count = await User.count();
  if (count === 0) {
    const [p1, p2, c1, c2] = await Promise.all([
      User.create({ name: "Best Painter", role: "painter" }),
      User.create({ name: "Pro Painter", role: "painter" }),
      User.create({ name: "Alice", role: "customer" }),
      User.create({ name: "Bob", role: "customer" }),
    ]);

    const now = new Date();
    const day = 24 * 3600 * 1000;
    await Availability.bulkCreate([
      { painterId: p1.id, startTime: new Date(now.getTime() + day), endTime: new Date(now.getTime() + day + 4*3600*1000) },
      { painterId: p1.id, startTime: new Date(now.getTime() + 2*day + 8*3600*1000), endTime: new Date(now.getTime() + 2*day + 12*3600*1000) },
      { painterId: p2.id, startTime: new Date(now.getTime() + day + 6*3600*1000), endTime: new Date(now.getTime() + day + 10*3600*1000) },
    ]);
  }
}

async function main() {
  if (arg === "--reset") {
    await sequelize.drop();
    await sequelize.sync({ force: true });
    await seed();
    console.log("Database reset & seeded.");
  } else if (arg === "--sync") {
    await sequelize.sync();
    await seed();
    console.log("Database synced & seeded (if empty).");
  } else {
    console.log("Use --sync or --reset");
  }
  await sequelize.close();
}

main().catch(err => { console.error(err); process.exit(1); });