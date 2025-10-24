
import { Request, Response } from 'express';
import { ChatSystem } from './../models/chat.model';
import { randomUUID } from 'crypto';

const chatSystem = ChatSystem.getInstance();

// Chat Creation Controllers
export const createSingleChat = async (req: Request, res: Response) => {
  try {
    const { creatorUid, otherParticipant } = req.body;
    
    if (!creatorUid || !otherParticipant) {
      return res.status(400).json({ error: 'creatorUid and otherParticipant are required' });
    }

    const chat = await chatSystem.createNewChat('single', creatorUid, 'N/A', otherParticipant);
    res.status(201).json(chat);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ error: 'Failed to create single chat', details: error.message });
    } else {
      res.status(500).json({ error: 'Failed to create single chat', details: String(error) });
    }
  }
};

export const createGroupChat = async (req: Request, res: Response) => {
  try {
    const { creatorUid, groupName, initialParticipants } = req.body;
    
    if (!creatorUid || !groupName) {
      return res.status(400).json({ error: 'creatorUid and groupName are required' });
    }

    const chat = await chatSystem.createNewChat('group', creatorUid, groupName);
    
    // Add initial participants if provided
    if (initialParticipants && Array.isArray(initialParticipants)) {
      for (const participant of initialParticipants) {
        await chatSystem.addParticipant(
          chat.correlationID, 
          participant.uid, 
          participant.roleId || 'normal'
        );
      }
    }

    res.status(201).json(chat);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ error: 'Failed to create group chat', details: error.message });
    } else {
      res.status(500).json({ error: 'Failed to create group chat', details: String(error) });
    }
  }
};

export const createNewsChat = async (req: Request, res: Response) => {
  try {
    const { creatorUid, groupName, sendToAll } = req.body;
    
    if (!creatorUid || !groupName) {
      return res.status(400).json({ error: 'creatorUid and groupName are required' });
    }

    const chat = await chatSystem.createNewChat('news', creatorUid, groupName);
    
    // Set if news should go to all users
    if (sendToAll) {
      chat.participants.all = true;
      await chatSystem.storeChat(chat);
    }

    res.status(201).json(chat);
   } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ error: 'Failed to create news chat', details: error.message });
    } else {
      res.status(500).json({ error: 'Failed to create news chat', details: String(error) });
    }
  }
};

// Chat Management Controllers
export const getChat = async (req: Request, res: Response) => {
  try {
    const { correlationID } = req.params;
    
    if (!correlationID) {
      return res.status(400).json({ error: 'correlationID is required' });
    }

    const chat = await chatSystem.getChat(correlationID);
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    res.status(200).json(chat);
 } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ error: 'Failed to get chat', details: error.message });
    } else {
      res.status(500).json({ error: 'Failed to get chat', details: String(error) });
    }
  }
};

export const addChatParticipant = async (req: Request, res: Response) => {
  try {
    const { correlationID } = req.params;
    const { uid, roleId } = req.body;
    
    if (!correlationID || !uid) {
      return res.status(400).json({ error: 'correlationID and uid are required' });
    }

    const participants = await chatSystem.addParticipant(
      correlationID, 
      uid, 
      roleId || 'normal'
    );
    
    res.status(200).json(participants);
 } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to add participant', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to add participant', details: String(error) });
  }
}
};

export const updateParticipantRole = async (req: Request, res: Response) => {
  try {
    const { correlationID, uid } = req.params;
    const { roleId } = req.body;
    
    if (!correlationID || !uid || !roleId) {
      return res.status(400).json({ error: 'correlationID, uid and roleId are required' });
    }

    const participants = await chatSystem.updateParticipantRole(
      correlationID, 
      uid, 
      roleId
    );
    
    res.status(200).json(participants);
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to update participant role', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to update participant role', details: String(error) });
  }
}
};

export const blockChatUser = async (req: Request, res: Response) => {
  try {
    const { correlationID, uid } = req.params;
    const { blocked } = req.body;
    
    if (!correlationID || !uid || typeof blocked !== 'boolean') {
      return res.status(400).json({ error: 'correlationID, uid and blocked (boolean) are required' });
    }

    const blockedStatus = await chatSystem.blockUser(
      correlationID, 
      uid, 
      blocked
    );
    
    res.status(200).json(blockedStatus);
 } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to block user', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to block user', details: String(error) });
  }
}
};

export const muteChatUser = async (req: Request, res: Response) => {
  try {
    const { correlationID, uid } = req.params;
    const { muted } = req.body;
    
    if (!correlationID || !uid || typeof muted !== 'boolean') {
      return res.status(400).json({ error: 'correlationID, uid and muted (boolean) are required' });
    }

    const mutedStatus = await chatSystem.muteUser(
      correlationID, 
      uid, 
      muted
    );
    
    res.status(200).json(mutedStatus);
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to mute user', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to mute user', details: String(error) });
  }
}
};

// Message Controllers
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { correlationID } = req.params;
    const { senderUid, text, voice, picsUrl } = req.body;
    
    if (!correlationID || !senderUid || (!text && !voice && !picsUrl)) {
      return res.status(400).json({ 
        error: 'correlationID, senderUid and at least one of text, voice or picsUrl are required' 
      });
    }

    const message = await chatSystem.addMessage(
      correlationID, 
      senderUid, 
      { text, voice, picsUrl }
    );
    
    res.status(201).json(message);
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to send message', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to send message', details: String(error) });
  }
}
};

export const addMessageReaction = async (req: Request, res: Response) => {
  try {
    const { correlationID, chat_uuid, uid } = req.params;
    const { icon } = req.body;
    
    if (!correlationID || !chat_uuid || !uid || !icon) {
      return res.status(400).json({ 
        error: 'correlationID, chat_uuid, uid and icon are required' 
      });
    }

    const reaction = await chatSystem.addReaction(
      correlationID, 
      chat_uuid, 
      uid, 
      icon
    );
    
    res.status(200).json(reaction);
 } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to add reaction', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to add reaction', details: String(error) });
  }
}
};

export const addMessageComment = async (req: Request, res: Response) => {
  try {
    const { correlationID, chat_uuid, uid } = req.params;
    const { message, voice } = req.body;
    
    if (!correlationID || !chat_uuid || !uid || (!message && !voice)) {
      return res.status(400).json({ 
        error: 'correlationID, chat_uuid, uid and at least one of message or voice are required' 
      });
    }

    const comment = await chatSystem.addComment(
      correlationID, 
      chat_uuid, 
      uid, 
      { message, voice }
    );
    
    res.status(200).json(comment);
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to add comment', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to add comment', details: String(error) });
  }
}
};

export const markMessageAsViewed = async (req: Request, res: Response) => {
  try {
    const { correlationID, chat_uuid, uid } = req.params;
    
    if (!correlationID || !chat_uuid || !uid) {
      return res.status(400).json({ 
        error: 'correlationID, chat_uuid and uid are required' 
      });
    }

    const viewStatus = await chatSystem.markAsViewed(
      correlationID, 
      chat_uuid, 
      uid
    );
    
    res.status(200).json(viewStatus);
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to mark message as viewed', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to mark message as viewed', details: String(error) });
  }
}
};

// Chat Settings Controllers
export const updateChatSettings = async (req: Request, res: Response) => {
  try {
    const { correlationID } = req.params;
    const { ReadOnly, comments, react, group_rules, groupAvator } = req.body;
    
    if (!correlationID) {
      return res.status(400).json({ error: 'correlationID is required' });
    }

    const chat = await chatSystem.getChat(correlationID);
    
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Update settings if provided
    if (typeof ReadOnly === 'boolean') chat.ReadOnly = ReadOnly;
    if (typeof comments === 'boolean') chat.comments = comments;
    if (typeof react === 'boolean') chat.react = react;
    if (group_rules) chat.group_rules = group_rules;
    if (groupAvator) chat.groupAvator = groupAvator;

    await chatSystem.storeChat(chat);
    
    res.status(200).json(chat);
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to update chat settings', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to update chat settings', details: String(error) });
  }
}
};

// Search Controllers
export const getUserChats = async (req: Request, res: Response) => {
  try {
    const { uid } = req.params;
    
    if (!uid) {
      return res.status(400).json({ error: 'uid is required' });
    }

    const userChats = await chatSystem.getUserChats(uid);
    
    res.status(200).json(userChats);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ error: 'Failed to get user chats', details: error.message });
    } else {
      res.status(500).json({ error: 'Failed to get user chats', details: String(error) });
    }
  }
};

// Close chat system (for testing/cleanup)
export const closeChatSystem = async (req: Request, res: Response) => {
  try {
    await chatSystem.close();
    res.status(200).json({ message: 'Chat system closed successfully' });
  } catch (error) {
  if (error instanceof Error) {
    res.status(500).json({ error: 'Failed to close chat system', details: error.message });
  } else {
    res.status(500).json({ error: 'Failed to close chat system', details: String(error) });
  }
}
};
export const getAllGroupChats = async (req: Request, res: Response) => {
  try {
    const groupChats = await chatSystem.getAllGroupChats();
    res.status(200).json(groupChats);
  } catch (error) {
    if (error instanceof Error) {
      res.status(500).json({ error: 'Failed to get group chats', details: error.message });
    } else {
      res.status(500).json({ error: 'Failed to get group chats', details: String(error) });
    }
  }
};