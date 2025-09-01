import { Sequelize, DataTypes, Op } from "sequelize";
import dotenv from "dotenv";
dotenv.config();

const storage = process.env.DB_STORAGE || "./data.sqlite";

export const sequelize = new Sequelize({
  dialect: "sqlite",
  storage,
  logging: false,
});

export const User = sequelize.define("User", {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  name: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM("painter", "customer"), allowNull: false },
  token: { type: DataTypes.STRING, unique: true }
}, { tableName: "users", timestamps: false });

export const Availability = sequelize.define("Availability", {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  startTime: { type: DataTypes.DATE, allowNull: false },
  endTime: { type: DataTypes.DATE, allowNull: false }
}, { tableName: "availability", timestamps: false });

export const Booking = sequelize.define("Booking", {
  id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  startTime: { type: DataTypes.DATE, allowNull: false },
  endTime: { type: DataTypes.DATE, allowNull: false },
  status: { type: DataTypes.ENUM("confirmed","cancelled"), allowNull: false, defaultValue: "confirmed" },
  createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.NOW }
}, { tableName: "bookings", updatedAt: false });

// Associations
User.hasMany(Availability, { foreignKey: "painterId", onDelete: "CASCADE" });
Availability.belongsTo(User, { as: "painter", foreignKey: "painterId" });

User.hasMany(Booking, { as: "PainterBookings", foreignKey: "painterId", onDelete: "CASCADE" });
User.hasMany(Booking, { as: "CustomerBookings", foreignKey: "customerId", onDelete: "CASCADE" });
Booking.belongsTo(User, { as: "painter", foreignKey: "painterId" });
Booking.belongsTo(User, { as: "customer", foreignKey: "customerId" });

export { Op };