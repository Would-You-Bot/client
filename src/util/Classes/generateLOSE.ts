import path from "node:path";
import Canvas from "@napi-rs/canvas";
import { UserModel } from "../Models/userModel";
import type WouldYou from "../wouldYou";

// Import font
Canvas.GlobalFonts.registerFromPath(
  path.join(__dirname, "..", "..", "data", "fonts", "Poppins-Black.ttf"),
  "Poppins-Black",
);

Canvas.GlobalFonts.registerFromPath(
  path.join(__dirname, "..", "..", "data", "fonts", "Poppins-Bold.ttf"),
  "Poppins-Bold",
);

Canvas.GlobalFonts.registerFromPath(
  path.join(__dirname, "..", "..", "data", "fonts", "Poppins-SemiBold.ttf"),
  "Poppins-SemiBold",
);

Canvas.GlobalFonts.registerFromPath(
  path.join(__dirname, "..", "..", "data", "fonts", "Poppins-Medium.ttf"),
  "Poppins-Medium",
);

export default class LOSE {
  private game: any;

  /**
   *
   * @param {Object} game
   * @returns {void}
   */

  setGame(game: any) {
    if (typeof game !== "object") {
      throw new TypeError(`Expected game object instead got ${typeof game}`);
    }
    this.game = game;
  }

  /**
   * This function builds the canvas
   * @param {Number} score
   * @returns {Promise<Buffer>}
   */

  async build(score: number, client: WouldYou) {
    const guild = await client.database.getGuild(this.game.guild);

    if (score > 0) {
      await UserModel.updateOne(
        { userID: this.game.creator },
        {
          $max: { "higherlower.highscore": score },
          $setOnInsert: { userID: this.game.creator },
        },
        { upsert: true, setDefaultsOnInsert: true },
      );
    }

    if (guild) {
      const existingScore = guild.gameScores.find(
        (e: any) => e.userID === this.game.creator,
      );

      if (!existingScore) {
        guild.gameScores.push({
          userID: this.game.creator,
          higherlower: score,
        });

        await client.database.updateGuild(this.game.guild || "", {
          gameScores: guild.gameScores,
        });
      } else if (score > existingScore.higherlower) {
        guild.gameScores = [
          ...guild.gameScores.filter(
            (gameScore: { userID: string }) =>
              gameScore.userID !== this.game.creator,
          ),
          {
            userID: this.game.creator,
            higherlower: score,
          },
        ];

        await client.database.updateGuild(this.game.guild || "", {
          gameScores: guild.gameScores,
        });
      }
    }

    // Create canvas
    const canvasObject = Canvas.createCanvas(1424, 512);
    const ctx = canvasObject.getContext("2d");

    // Background
    const [image1] = await Promise.all([
      Canvas.loadImage("https://wouldyoubot.gg/cdn/higherlower/lose.png"),
    ]);

    ctx.drawImage(image1, 0, 0, 1424, 512);

    // Stats
    ctx.beginPath();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.font = "50px Poppins-SemiBold";
    ctx.textAlign = "center";
    ctx.fillText(`Score: ${score}`, 712, 280);
    ctx.closePath();

    const img = await canvasObject.encode("png");
    Canvas.clearAllCache();

    return img;
  }
}
