import { captureException } from "@sentry/node";
import { gray, green, white } from "chalk-advanced";
import { type Model, connect, set } from "mongoose";
import { GuildModel, type IGuildModel } from "./Models/guildModel";
import { type IUserModel, UserModel } from "./Models/userModel";
import type WouldYou from "./wouldYou";

const GUILD_CACHE_TTL_MS = 60_000;

export default class DatabaseHandler {
  private cache: Map<string, IGuildModel>;
  private guildCacheTimestamps: Map<string, number>;
  private userCache: Map<string, IUserModel>;
  private userModel: Model<IUserModel>;
  private guildModel: Model<IGuildModel>;
  private connectionString: string;
  /**
   * Create a database handler
   * @param {string} connectionString the connection string
   */
  constructor(connectionString: string) {
    this.cache = new Map();
    this.guildCacheTimestamps = new Map();
    this.userCache = new Map();
    this.guildModel = GuildModel;
    this.userModel = UserModel;
    this.connectionString = connectionString;
  }

  /**
   * This is the cache sweeper to keep the cache clean!
   * @param client the client object
   */
  startSweeper(client: WouldYou) {
    setInterval(
      () => {
        const guilds = this.cache.values();
        for (const g of guilds) {
          if (!client?.guilds?.cache?.has(g?.guildID)) {
            this.cache.delete(g?.guildID);
            this.guildCacheTimestamps.delete(g?.guildID);
          }
        }
        this.userCache.clear();
      },
      60 * 60 * 1000,
    );
  }

  /**
   * Connect to the mongoose database
   * @returns {Promise<void>}
   */
  async connectToDatabase(): Promise<void> {
    set("strictQuery", true);
    await connect(this.connectionString)
      .catch((err) => {
        captureException(err);
      })
      .then(() =>
        console.log(
          `${white("Database")} ${gray(">")} ${green("Successfully loaded database")}`,
        ),
      );
  }

  /**
   * Fetch a guild from the database (Not suggested use .get()!)
   * @param {number|string} guildId the server id
   * @param {boolean} createIfNotFound create a database entry if not found
   * @returns {this.guildModel}
   * @private
   */
  async fetchGuild(guildId: number | string, createIfNotFound = false) {
    const id = String(guildId);
    if (!createIfNotFound) {
      return this.guildModel.findOne({ guildID: id }).lean();
    }

    try {
      return await this.guildModel
        .findOneAndUpdate(
          { guildID: id },
          {
            $setOnInsert: {
              guildID: id,
              language: "en_EN",
              botJoined: (Date.now() / 1000) | 0,
            },
          },
          {
            upsert: true,
            returnDocument: "after",
            setDefaultsOnInsert: true,
          },
        )
        .lean();
    } catch (err: any) {
      if (err?.code === 11000) {
        return this.guildModel.findOne({ guildID: id }).lean();
      }
      throw err;
    }
  }

  /**
   * Get a guild database from the cache
   * @param {string} guildId the server id
   * @param {boolean} createIfNotFound create a database entry if not found
   * @param {boolean} force if it should force fetch the guild
   * @returns {this.guildModel}
   */
  async getGuild(
    guildId: string,
    createIfNotFound = true,
    force = false,
  ): Promise<IGuildModel | null> {
    const id = String(guildId);
    const cached = this.cache.get(id);
    if (
      !force &&
      cached &&
      Date.now() - (this.guildCacheTimestamps.get(id) ?? 0) <
        GUILD_CACHE_TTL_MS
    ) {
      return cached;
    }

    const fetched = await this.fetchGuild(id, createIfNotFound);
    if (fetched) {
      const data = (fetched as any)?.toObject?.() ?? fetched;
      this.cache.set(id, data as IGuildModel);
      this.guildCacheTimestamps.set(id, Date.now());
      return data as IGuildModel;
    }
    this.cache.delete(id);
    this.guildCacheTimestamps.delete(id);
    return null;
  }

  /**
   * Delete a guild from the db and the cache
   * @param {number|string} guildId the server id
   * @param {boolean} onlyCache if you want to only delete the cache
   * @returns {Promise<deleteMany|boolean>}
   */
  async deleteGuild(guildId: number | string, onlyCache = false) {
    const id = String(guildId);
    this.cache.delete(id);
    this.guildCacheTimestamps.delete(id);

    return onlyCache ? true : this.guildModel.deleteMany({ guildID: id });
  }

  /**
   * Update the settings from a guild
   * @param {string} guildId the server id
   * @param {object | this.guildModel} data the updated or new data
   * @param {boolean} createIfNotFound create a database entry if not found
   * @returns {Promise<this.guildModel|null>}
   */
  async updateGuild(
    guildId: string,
    data: object | IGuildModel,
    createIfNotFound = false,
  ) {
    const id = String(guildId);
    const result = await this.guildModel.updateOne(
      { guildID: id },
      data,
      createIfNotFound ? { upsert: true, setDefaultsOnInsert: true } : undefined,
    );

    const cached = this.cache.get(id);
    if (cached && data && typeof data === "object") {
      const plainData: any =
        typeof (data as any).toObject === "function"
          ? (data as any).toObject()
          : data;
      for (const [key, value] of Object.entries(plainData)) {
        if (!key.startsWith("$") && value !== undefined)
          (cached as any)[key] = value;
      }
    }

    return result;
  }

  /**
   * Fetch a user from the database (Not suggested use .get()!)
   * @param {number|string} userId the user id
   * @param {boolean} createIfNotFound create a database entry if not found
   * @returns {this.userModel}
   * @private
   */
  async fetchUser(userId: number | string, createIfNotFound = false) {
    const id = String(userId);
    if (!createIfNotFound) {
      return this.userModel.findOne({ userID: id }).lean();
    }

    try {
      return await this.userModel
        .findOneAndUpdate(
          { userID: id },
          { $setOnInsert: { userID: id } },
          {
            upsert: true,
            returnDocument: "after",
            setDefaultsOnInsert: true,
          },
        )
        .lean();
    } catch (err: any) {
      if (err?.code === 11000) {
        return this.userModel.findOne({ userID: id }).lean();
      }
      throw err;
    }
  }

  /**
   * Get a user database from the cache
   * @param {string} userId the user id
   * @param {boolean} createIfNotFound create a database entry if not found
   * @param {boolean} force if it should force fetch the user
   * @returns {this.userModel}
   */
  async getUser(
    userId: string,
    createIfNotFound = true,
    force = false,
  ): Promise<IUserModel | null> {
    const id = String(userId);
    if (force) return this.fetchUser(id, createIfNotFound) as Promise<any>;

    if (this.userCache.has(id)) {
      return this.userCache.get(id) || null;
    }

    const fetched = await this.fetchUser(id, createIfNotFound);
    if (fetched) {
      const data = (fetched as any)?.toObject?.() ?? fetched;
      this.userCache.set(id, data as IUserModel);
      return data as IUserModel;
    }
    return null;
  }

  /**
   * Delete a user from the db and the cache
   * @param {number|string} userId the user id
   * @param {boolean} onlyCache if you want to only delete the cache
   * @returns {Promise<deleteMany|boolean>}
   */
  async deleteUser(userId: number | string, onlyCache = false) {
    const id = String(userId);
    this.userCache.delete(id);

    return onlyCache ? true : this.userModel.deleteMany({ userID: id });
  }

  /**
   * Update the settings from a user
   * @param {number|string} userId the user id
   * @param {object | this.userModel} data the updated or new data
   * @param {boolean} createIfNotFound create a database entry if not found
   * @returns {Promise<this.userModel|null>}
   */

  async updateUser(
    userId: number | string,
    data: object | IUserModel,
    createIfNotFound = false,
  ) {
    const id = String(userId);
    const oldData = await this.getUser(id, createIfNotFound);

    if (oldData) {
      const plainData: any =
        typeof (data as any).toObject === "function"
          ? (data as any).toObject()
          : data;
      const result = await this.userModel.updateOne(
        { userID: id },
        { $set: plainData },
      );
      this.userCache.set(id, { ...oldData, ...plainData } as IUserModel);
      return result;
    }
    return null;
  }

  /**
   * Fetch all available settings
   * @returns {Promise<this.guildModal[]>}
   */
  async getAll() {
    return this.guildModel.find();
  }
  /**
   * @name getAllActiveDailyMessageGuilds
   * @description Fetch all the active dailyMessage guilds.
   * @returns {Promise<IGuildModel[]>}
   */
  async getAllActiveDailyMessageGuilds(): Promise<IGuildModel[]> {
    return this.guildModel.find({ dailyMsg: true });
  }
}
