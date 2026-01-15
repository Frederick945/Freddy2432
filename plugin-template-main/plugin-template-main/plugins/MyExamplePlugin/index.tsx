import { definePluginSettings } from "@vencord/types/api/settings";
import definePlugin, { OptionType } from "@vencord/types/utils/types";
import { findStoreLazy } from "@vencord/types/webpack";
import { addListener, removeListener } from "@vencord/types/webpack/common/EventEmitter";

// Stores de Discord
const MessageStore = findStoreLazy("MessageStore") as typeof import("@vencord/types/webpack/common").MessageStore;
const UserStore = findStoreLazy("UserStore") as typeof import("@vencord/types/webpack/common").UserStore;

const settings = definePluginSettings({
    watchUsers: {
        type: OptionType.STRING,
        description: "IDs de usuarios a notificar (separados por comas)",
        default: "761964703710052372,1410649152018190488"
    },
    watchGroups: {
        type: OptionType.STRING,
        description: "IDs de grupos a notificar (separados por comas)",
        default: "1351635307899916370"
    }
});

// Convierte las cadenas de configuración en arrays
const getWatchLists = () => ({
    users: settings.store.watchUsers.split(",").map(s => s.trim()).filter(Boolean),
    groups: settings.store.watchGroups.split(",").map(s => s.trim()).filter(Boolean)
});

// Listener de mensajes
const onMessage = (message: any) => {
    const { users, groups } = getWatchLists();

    const authorId = message.author?.id;
    const channelId = message.channel_id;

    // Solo si el autor o el grupo está en la lista
    if (users.includes(authorId) || groups.includes(channelId)) {
        // Pone la app en modo "notificación roja"
        const nativeApp = window.require?.("electron").remote.app || window.require?.("electron").app;
        if (nativeApp?.badgeCount !== undefined) {
            nativeApp.setBadgeCount(1);
        }
    }
};

export default definePlugin({
    name: "SelectiveBadgePlugin",
    description: "Solo muestra la notificación en la barra de tareas para ciertos usuarios o grupos",
    authors: [
        { name: "Me", id: 1234567890n }
    ],
    settings,
    patches: [],

    start() {
        console.log(this.name, "started");
        addListener(MessageStore, "MESSAGE_CREATE", onMessage);
    },

    stop() {
        console.log(this.name, "stopped");
        removeListener(MessageStore, "MESSAGE_CREATE", onMessage);

        // Limpia badge al desactivar
        const nativeApp = window.require?.("electron").remote.app || window.require?.("electron").app;
        if (nativeApp?.badgeCount !== undefined) nativeApp.setBadgeCount(0);
    }
});
