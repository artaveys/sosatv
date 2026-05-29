require('dotenv').config();
const fs = require('fs');

const {
    Client,
    GatewayIntentBits,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const TOKEN = process.env.TOKEN;
const DATA_FILE = './data.json';

let roster = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
let rosterMessage = null;

const allowedRole = 'Staff';

// =====================
// SAVE
// =====================
function save() {
    fs.writeFileSync(DATA_FILE, JSON.stringify(roster, null, 2));
}

// =====================
// TEXT RENDER
// =====================
function render() {

    let text = '**СОСТАВ**\n\n';

    for (const role in roster) {

        let title = role;

        if (role === "Leader") {
            title = "⭐ Leader";
        }

        text += `**${title}**\n`;

        if (roster[role].length === 0) {
            text += '• Пусто\n';
        } else {
            roster[role].forEach(id => {
                text += `• <@${id}>\n`;
            });
        }

        text += '\n';
    }

    return text;
}

// =====================
// BUTTONS
// =====================
function buttons() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('refresh')
            .setLabel('🔄 Обновить')
            .setStyle(ButtonStyle.Primary)
    );
}

// =====================
// BOT READY
// =====================
client.on('ready', () => {
    console.log(`BOT ONLINE: ${client.user.tag}`);
});

// =====================
// BUTTON ACTION
// =====================
client.on('interactionCreate', async (i) => {

    if (!i.isButton()) return;

    if (i.customId === 'refresh') {
        await i.update({
            content: render(),
            components: [buttons()]
        });
    }
});

// =====================
// COMMANDS
// =====================
client.on('messageCreate', async (msg) => {

    if (msg.author.bot) return;
    if (!msg.member.roles.cache.some(r => r.name === allowedRole)) return;

    // !setup
    if (msg.content === '!setup') {

        rosterMessage = await msg.channel.send({
            content: render(),
            components: [buttons()]
        });

        return msg.delete();
    }

    // !add "Role" @user
    if (msg.content.startsWith('!add')) {

        const user = msg.mentions.users.first();
        const role = msg.content.match(/"(.+?)"/)?.[1];

        if (!user || !role || !roster[role]) return msg.delete();

        if (!roster[role].includes(user.id)) {
            roster[role].push(user.id);
        }

        save();

        if (rosterMessage) {
            rosterMessage.edit({
                content: render(),
                components: [buttons()]
            });
        }

        msg.delete();
    }

    // !remove "Role" @user
    if (msg.content.startsWith('!remove')) {

        const user = msg.mentions.users.first();
        const role = msg.content.match(/"(.+?)"/)?.[1];

        if (!user || !role || !roster[role]) return msg.delete();

        roster[role] = roster[role].filter(id => id !== user.id);

        save();

        if (rosterMessage) {
            rosterMessage.edit({
                content: render(),
                components: [buttons()]
            });
        }

        msg.delete();
    }
});

client.login(TOKEN);