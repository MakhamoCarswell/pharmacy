import { Redis } from '@upstash/redis';
import { randomUUID } from "crypto";

// Interfaces
interface ParticipantRoles {
  [uid: string]: string; // roleId
}

interface ParticipantInfo {
  all: boolean;
  roles: ParticipantRoles;
}

interface BlockedStatus {
  [uid: string]: boolean;
}

interface MutedStatus {
  [uid: string]: boolean;
}

interface ViewStatus {
  [uid: string]: boolean;
}

interface Reaction {
  [uid: string]: string; // icon
}

interface Comment {
  [commentID: string]: {
    sender: string;
    message?: string;
    voice?: string;
    timestamp: string;
    react?: Reaction;
  };
}

interface Picture {
  url: string;
  comments?: Comment;
  react?: Reaction;
}

interface Pictures {
  [urlKey: string]: Picture;
}

interface ChatMessage {
  chat_uuid: string;
  timestamp: string;
  sender: string;
  senderDeleteAll: boolean;
  senderPersonalDel: boolean;
  senderPersonalEdit: boolean;
  viewDelete: ViewStatus;
  viewReport: ViewStatus;
  message?: string;
  voice?: string;
  react?: Reaction;
  comments?: Comment;
  picsUrl?: Pictures;
  viewBy?: ViewStatus;
}

interface Conversation {
  [chat_uuid: string]: ChatMessage;
}

interface ChatGroup {
  correlationID: string;
  chatType: "single" | "group" | "news";
  group_name: string;
  group_rules: string;
  ReadOnly: boolean;
  comments: boolean;
  react: boolean;
  groupAvator: string;
  participants: ParticipantInfo;
  isBlocked: BlockedStatus;
  isMuted: MutedStatus;
  conversation: Conversation;
  viewBy: ViewStatus;
}

export class ChatSystem {
  private static instance: ChatSystem;
  private redis: Redis;
  private isChatsAvailable: boolean = false;

 private constructor() {
    this.redis = new Redis({
        url: process.env.REDIS_URL,
        token: process.env.REDIS_TOKEN,
    });
}

  public static getInstance(): ChatSystem {
    if (!ChatSystem.instance) {
      ChatSystem.instance = new ChatSystem();
    }
    return ChatSystem.instance;
  }

  public getChatAvailability(): boolean {
    return this.isChatsAvailable;
  }

  private setChatAvailability(available: boolean): void {
    this.isChatsAvailable = available;
  }

  private createDefaultChatGroup(
    chatType: "single" | "group" | "news",
    creatorUid: string,
    groupName: string = "N/A",
    otherParticipant: string | null = null
  ): ChatGroup {
    let correlationID: string;
    
    if (chatType === "single" && otherParticipant) {
      const users = [creatorUid, otherParticipant].sort();
      correlationID = `single_${users.join('_')}`;
    } else if (chatType === "group") {
      correlationID = `group_${groupName.toLowerCase().replace(/\s+/g, '_')}`;
    } else {
      correlationID = `news_${randomUUID()}`;
    }
    
    const participants: ParticipantInfo = {
      all: false,
      roles: {
        [creatorUid]: "admin"
      }
    };
    
    if (chatType === "single" && otherParticipant) {
      participants.roles[otherParticipant] = "normal";
    }

    return {
      correlationID,
      chatType,
      group_name: chatType === "single" ? "N/A" : groupName,
      group_rules: chatType === "single" ? "N/A" : "",
      ReadOnly: false,
      comments: true,
      react: true,
      groupAvator: "",
      participants,
      isBlocked: {},
      isMuted: {},
      conversation: {},
      viewBy: {}
    };
  }

  async createNewChat(
    chatType: "single" | "group" | "news",
    creatorUid: string,
    groupName: string = "N/A",
    otherParticipant: string | null = null
  ): Promise<ChatGroup> {
    if (chatType === "single" && otherParticipant) {
      const existingChat = await this.getChat(`single_${[creatorUid, otherParticipant].sort().join('_')}`);
      if (existingChat) {
        return existingChat;
      }
    }

    if (chatType === "group") {
      const existingChat = await this.getChat(`group_${groupName.toLowerCase().replace(/\s+/g, '_')}`);
      if (existingChat) {
        throw new Error("Group with this name already exists");
      }
    }

    const newChat = this.createDefaultChatGroup(chatType, creatorUid, groupName, otherParticipant);
    await this.storeChat(newChat);
    return newChat;
  }

  private async findExistingSingleChat(uid1: string, uid2: string): Promise<ChatGroup | null> {
    try {
      const keys = await this.redis.keys('chat:*');
      const chatPromises = keys.map(key => this.redis.get(key));
      const chatData = await Promise.all(chatPromises);
      
      for (const data of chatData) {
        if (typeof data !== 'string') continue;
        
        const chat: ChatGroup = JSON.parse(data);
        if (chat.chatType === "single" && 
            chat.participants.roles[uid1] && 
            chat.participants.roles[uid2]) {
          return chat;
        }
      }
      
      return null;
    } catch (error) {
      console.error("Error finding existing chat:", error);
      return null;
    }
  }

  async storeChat(chat: ChatGroup): Promise<void> {
    try {
      await this.redis.set(`chat:${chat.correlationID}`, JSON.stringify(chat));
    } catch (error) {
      console.error("Redis storage failed:", error);
      throw error;
    }
  }
async getAllGroupChats(): Promise<ChatGroup[]> {
  try {
    this.setChatAvailability(false);
    
    // Get all chat keys
    const keys = await this.redis.keys('chat:*');
    if (!keys || keys.length === 0) {
      this.setChatAvailability(true);
      return [];
    }

    // Get all chats at once using MGET
    const chatData = await this.redis.mget(...keys);
    
    const groupChats: ChatGroup[] = [];
    
    for (const data of chatData) {
      if (!data) continue;

      try {
        // Parse the chat data
        const chat = typeof data === 'string' ? JSON.parse(data) : data;
        
        // Check if it's a valid group chat
        if (chat?.chatType === "group") {
          // Ensure it has required fields
          if (chat.correlationID && chat.participants) {
            groupChats.push(chat);
          }
        }
      } catch (parseError) {
        console.error('Error parsing chat data:', parseError);
        continue;
      }
    }
    
    this.setChatAvailability(true);
    return groupChats;
  } catch (error) {
    this.setChatAvailability(true);
    console.error("Error getting group chats:", error);
    return [];
  }
}
  async getChat(correlationID: string): Promise<ChatGroup | null> {
    try {
      correlationID = correlationID.trim();
      if (!correlationID) {
        console.error('Empty correlationID provided');
        return null;
      }
  
      const redisKey = `chat:${correlationID}`;
      console.log(`Fetching chat with key: ${redisKey}`);
  
      const data = await this.redis.get(redisKey);
      
      if (data === null) {
        console.log(`No chat found with key: ${redisKey}`);
        return null;
      }
  
      if (typeof data === 'string') {
        try {
          const chat = JSON.parse(data) as ChatGroup;
          if (!chat.correlationID) {
            console.error('Parsed chat is missing correlationID');
            return null;
          }
          return chat;
        } catch (parseError) {
          console.error('Failed to parse chat data:', parseError);
          return null;
        }
      }
  
      if (typeof data === 'object' && data !== null && 'correlationID' in data) {
        return data as ChatGroup;
      }
  
      console.error('Unexpected data format received:', typeof data);
      return null;
    } catch (error) {
      console.error("Redis retrieval failed:", error);
      return null;
    }
  }

  async addMessage(
    correlationID: string,
    senderUid: string,
    message: {
      text?: string;
      voice?: string;
      picsUrl?: string[];
    }
  ): Promise<ChatMessage | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat) {
        throw new Error("Chat not found");
      }

      if (chat.isBlocked[senderUid] || chat.isMuted[senderUid]) {
        throw new Error("User is blocked or muted in this chat");
      }

      const chat_uuid = randomUUID();
      const timestamp = new Date().toISOString();

      const newMessage: ChatMessage = {
        chat_uuid,
        timestamp,
        sender: senderUid,
        senderDeleteAll: chat.participants.roles[senderUid] === "admin",
        senderPersonalDel: true,
        senderPersonalEdit: true,
        viewDelete: {},
        viewReport: {},
        message: message.text,
        voice: message.voice,
      };

      if (message.picsUrl && message.picsUrl.length > 0) {
        const pics: Pictures = {};
        message.picsUrl.forEach((url, index) => {
          pics[`url_${index}`] = {
            url,
            react: {},
            comments: {}
          };
        });
        newMessage.picsUrl = pics;
      }

      chat.conversation[chat_uuid] = newMessage;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return newMessage;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async addReaction(
    correlationID: string,
    chat_uuid: string,
    uid: string,
    icon: string
  ): Promise<Reaction | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat || !chat.conversation[chat_uuid]) {
        throw new Error("Chat or message not found");
      }

      if (!chat.react) {
        throw new Error("Reactions are disabled in this chat");
      }

      const message = chat.conversation[chat_uuid];
      if (!message.react) {
        message.react = {};
      }

      message.react[uid] = icon;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return message.react;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async addComment(
    correlationID: string,
    chat_uuid: string,
    uid: string,
    comment: {
      message?: string;
      voice?: string;
    }
  ): Promise<Comment | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat || !chat.conversation[chat_uuid]) {
        throw new Error("Chat or message not found");
      }

      if (!chat.comments) {
        throw new Error("Comments are disabled in this chat");
      }

      const message = chat.conversation[chat_uuid];
      if (!message.comments) {
        message.comments = {};
      }

      const commentID = randomUUID();
      
      message.comments[commentID] = {
        sender: uid,
        message: comment.message,
        voice: comment.voice,
        timestamp: new Date().toISOString(),
        react: {}
      };

      await this.storeChat(chat);
      this.setChatAvailability(true);

      return message.comments;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async addParticipant(
    correlationID: string,
    uid: string,
    roleId: string = "normal"
  ): Promise<ParticipantInfo | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat) {
        throw new Error("Chat not found");
      }

      if (chat.chatType === "single") {
        throw new Error("Cannot add participants to single chat");
      }

      chat.participants.roles[uid] = roleId;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return chat.participants;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async updateParticipantRole(
    correlationID: string,
    uid: string,
    roleId: string
  ): Promise<ParticipantInfo | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat) {
        throw new Error("Chat not found");
      }

      if (!chat.participants.roles[uid]) {
        throw new Error("Participant not found in chat");
      }

      chat.participants.roles[uid] = roleId;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return chat.participants;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async blockUser(
    correlationID: string,
    uid: string,
    blocked: boolean
  ): Promise<BlockedStatus | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat) {
        throw new Error("Chat not found");
      }

      chat.isBlocked[uid] = blocked;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return chat.isBlocked;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async muteUser(
    correlationID: string,
    uid: string,
    muted: boolean
  ): Promise<MutedStatus | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat) {
        throw new Error("Chat not found");
      }

      chat.isMuted[uid] = muted;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return chat.isMuted;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async markAsViewed(
    correlationID: string,
    chat_uuid: string,
    uid: string
  ): Promise<ViewStatus | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat || !chat.conversation[chat_uuid]) {
        throw new Error("Chat or message not found");
      }

      const message = chat.conversation[chat_uuid];
      message.viewBy = message.viewBy || {};
      message.viewBy[uid] = true;

      await this.storeChat(chat);
      this.setChatAvailability(true);

      return message.viewBy;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async updateAllFlag(
    correlationID: string,
    all: boolean
  ): Promise<ParticipantInfo | null> {
    try {
      this.setChatAvailability(false);
      const chat = await this.getChat(correlationID);
      if (!chat) {
        throw new Error("Chat not found");
      }

      chat.participants.all = all;
      await this.storeChat(chat);
      this.setChatAvailability(true);

      return chat.participants;
    } catch (error) {
      this.setChatAvailability(true);
      throw error;
    }
  }

  async getUserChats(uid: string): Promise<ChatGroup[]> {
    try {
      this.setChatAvailability(false);
      const keys = await this.redis.keys('chat:*');
      const chatPromises = keys.map(key => this.redis.get(key));
      const chatData = await Promise.all(chatPromises);
      
      const userChats: ChatGroup[] = [];
      for (const data of chatData) {
        if (typeof data !== 'string') continue;
        
        const chat: ChatGroup = JSON.parse(data);
        if (chat.participants.roles[uid] || chat.participants.all) {
          userChats.push(chat);
        }
      }
      
      this.setChatAvailability(true);
      return userChats;
    } catch (error) {
      this.setChatAvailability(true);
      console.error("Error getting user chats:", error);
      return [];
    }
  }

  async close(): Promise<void> {
    return Promise.resolve();
  }
}