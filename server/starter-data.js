export const DEFAULT_DECORATIONS = {
  wreath: true,
  garland: true,
  stockings: true,
  rug: true,
  fairyLights: true,
  snowmanOutside: true,
  candyCanes: true,
  fireplaceStyle: 'brick',
  treeSkirtColor: '#b51d2d',
  ornamentDensity: 'lush'
};

export const STARTER_GIFTS = [
  {
    name: 'Cuddly Teddy Bear',
    description: 'Soft caramel plush teddy bear wearing a cozy velvet bow tie — loved by every dreamer.',
    keywords: 'teddy, bear, plush, soft, cuddle, toy, animal, kids, brown',
    category: 'plush',
    modelType: 'preset', modelPreset: 'teddy', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 0, scale: 1.05,
    area: 'warehouse', posX: -3.8, posY: 0.9, posZ: 6.8, rotY: 0.35
  },
  {
    name: 'North Pole Express Train',
    description: 'Painted red and sapphire steam locomotive with brass boiler and wooden wheels.',
    keywords: 'train, locomotive, express, railway, red, toy, steam, classic, wheels',
    category: 'vehicle',
    modelType: 'preset', modelPreset: 'train', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 2, scale: 1.15,
    area: 'warehouse', posX: 3.8, posY: 0.9, posZ: 6.8, rotY: -0.45
  },
  {
    name: 'Retro Tin Robot',
    description: 'Sky-blue wind-up companion with glowing antennae and articulated chrome boots.',
    keywords: 'robot, sci-fi, retro, blue, metal, space, toy, bot, gadget',
    category: 'tech',
    modelType: 'preset', modelPreset: 'robot', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 1, scale: 1.05,
    area: 'warehouse', posX: -8.2, posY: 0.9, posZ: 2.8, rotY: 0.9
  },
  {
    name: 'Crystal Snow Globe',
    description: 'Hand-blown glass dome cradling a snowy pine tree and glittering golden star.',
    keywords: 'snowglobe, snow globe, crystal, glass, sphere, winter, magic, decor, tree',
    category: 'keepsake',
    modelType: 'preset', modelPreset: 'snowglobe', shapeHint: 'sphere', wrapMode: 'ribboned', paperStyle: 4, scale: 1.0,
    area: 'warehouse', posX: 8.2, posY: 0.9, posZ: 2.8, rotY: -0.8
  },
  {
    name: 'Golden Star Trophy',
    description: 'Radiant North Pole star mounted on a polished walnut pedestal for someone special.',
    keywords: 'star, trophy, gold, award, shiny, bright, wish, magic, champion',
    category: 'keepsake',
    modelType: 'preset', modelPreset: 'star', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 4, scale: 1.0,
    area: 'warehouse', posX: -8.2, posY: 0.9, posZ: -4.8, rotY: 0.4
  },
  {
    name: 'Mini Rock Guitar',
    description: 'Cherry-red electric mini guitar tuned for cheerful holiday carol jams.',
    keywords: 'guitar, music, rock, instrument, red, song, concert, band, audio',
    category: 'music',
    modelType: 'preset', modelPreset: 'guitar', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 3, scale: 1.1,
    area: 'warehouse', posX: 8.2, posY: 0.9, posZ: -4.8, rotY: -0.5
  },
  {
    name: 'Peppermint Toy Rocket',
    description: 'Ready-for-launch holiday rocket painted in candy cream and crimson fins.',
    keywords: 'rocket, space, ship, astronaut, launch, fly, adventure, red, sci-fi',
    category: 'vehicle',
    modelType: 'preset', modelPreset: 'rocket', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 2, scale: 1.05,
    area: 'warehouse', posX: -3.8, posY: 0.9, posZ: -8.4, rotY: 0.2
  },
  {
    name: 'Frosted Holiday Cake',
    description: 'Three-tier strawberry-cream storybook celebration cake topped with a ruby cherry.',
    keywords: 'cake, dessert, sweet, food, bakery, party, strawberry, cream, treat',
    category: 'treat',
    modelType: 'preset', modelPreset: 'cake', shapeHint: 'cylinder', wrapMode: 'ribboned', paperStyle: 0, scale: 1.0,
    area: 'warehouse', posX: 3.8, posY: 0.9, posZ: -8.4, rotY: -0.2
  },
  {
    name: 'Wooden Nutcracker',
    description: 'Classic painted soldier nutcracker crafted from birchwood in Santa’s workshop.',
    keywords: 'nutcracker, soldier, wood, classic, christmas, doll, figurine, traditional',
    category: 'keepsake',
    modelType: 'preset', modelPreset: 'nutcracker', shapeHint: 'cylinder', wrapMode: 'fitted', paperStyle: 0, scale: 1.1,
    area: 'warehouse', posX: -12.2, posY: 0.9, posZ: 9.2, rotY: 0.6
  },
  {
    name: 'Aurora Lantern',
    description: 'Warm glowing brass lantern holding shimmering northern lights magic inside.',
    keywords: 'lantern, light, lamp, aurora, glow, brass, candle, cozy, night',
    category: 'decor',
    modelType: 'preset', modelPreset: 'lantern', shapeHint: 'cylinder', wrapMode: 'ribboned', paperStyle: 4, scale: 1.0,
    area: 'warehouse', posX: 12.2, posY: 0.9, posZ: 9.2, rotY: -0.6
  },
  {
    name: 'Crimson Surprise Box',
    description: 'Traditional storybook scarlet gift box tied neatly with golden satin ribbon.',
    keywords: 'box, classic, crimson, red, traditional, surprise, ribbon, present',
    category: 'classic',
    modelType: 'box', modelPreset: 'classic_box', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 0, scale: 0.95,
    area: 'warehouse', posX: -1.8, posY: 0.4, posZ: 9.6, rotY: 0.22
  },
  {
    name: 'Emerald Classic Box',
    description: 'Deep pine-green keepsake parcel ready for a thoughtful holiday note.',
    keywords: 'box, classic, emerald, green, traditional, keepsake, present',
    category: 'classic',
    modelType: 'box', modelPreset: 'classic_box', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 1, scale: 0.92,
    area: 'warehouse', posX: 1.8, posY: 0.4, posZ: 9.6, rotY: -0.18
  },
  {
    name: 'Golden Music Box',
    description: 'Clockwork velvet keepsake box that chimes Jingle Bells when opened.',
    keywords: 'music box, box, gold, chime, song, melody, clockwork, jewel',
    category: 'music',
    modelType: 'preset', modelPreset: 'musicbox', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 3, scale: 0.95,
    area: 'wrapping', posX: 31, posY: 1.12, posZ: -1.6, rotY: 0.3
  },
  {
    name: 'Plush Snowy Reindeer',
    description: 'Cheerful velvet reindeer sporting tiny golden antlers and a bright red scarf.',
    keywords: 'reindeer, rudolph, deer, plush, animal, soft, toy, red nose, sleigh',
    category: 'plush',
    modelType: 'preset', modelPreset: 'reindeer', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 1, scale: 1.05,
    area: 'wrapping', posX: 47, posY: 1.12, posZ: 1.4, rotY: -0.4
  },
  {
    name: 'Royal Sapphire Parcel',
    description: 'Sparkling sapphire classic box staged near the Grand Dispatch sleigh chute.',
    keywords: 'box, classic, sapphire, blue, parcel, dispatch, royal, gift',
    category: 'classic',
    modelType: 'box', modelPreset: 'classic_box', shapeHint: 'box', wrapMode: 'fitted', paperStyle: 2, scale: 0.96,
    area: 'dispatch', posX: -7.5, posY: 0.9, posZ: 25.5, rotY: 0.15
  }
];

export function formatHouseRow(row) {
  if (!row) return null;
  let decorations = { ...DEFAULT_DECORATIONS };
  try { decorations = { ...DEFAULT_DECORATIONS, ...JSON.parse(row.decorations_json || '{}') }; } catch {}
  return {
    userId: row.user_id,
    houseTitle: row.house_title,
    theme: row.theme,
    exteriorColor: row.exterior_color,
    trimColor: row.trim_color,
    roofColor: row.roof_color,
    interiorTheme: row.interior_theme,
    wallColor: row.wall_color,
    floorStyle: row.floor_style,
    treeTheme: row.tree_theme,
    treeStarStyle: row.tree_star_style,
    lightsColor: row.lights_color,
    decorations,
    updatedAt: Number(row.updated_at)
  };
}

export function formatGiftRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    keywords: row.keywords,
    keywordList: String(row.keywords || '').split(',').map(s => s.trim()).filter(Boolean),
    category: row.category,
    modelType: row.model_type,
    modelPreset: row.model_preset,
    modelUrl: row.model_url,
    originalFilename: row.original_filename,
    shapeHint: row.shape_hint,
    wrapMode: row.wrap_mode,
    paperStyle: Number(row.paper_style),
    scale: Number(row.scale),
    area: row.area,
    position: { x: Number(row.pos_x), y: Number(row.pos_y), z: Number(row.pos_z) },
    rotationY: Number(row.rot_y),
    active: Boolean(row.active),
    createdBy: row.created_by,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at)
  };
}

export function formatDeliveryRow(row) {
  if (!row) return null;
  let snapshot = {};
  try { snapshot = JSON.parse(row.gift_snapshot_json || '{}'); } catch {}
  return {
    id: row.id,
    giftId: row.gift_id,
    gift: snapshot,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    recipientId: row.recipient_id,
    recipientName: row.recipient_name,
    recipientEmail: row.recipient_email,
    personalNote: row.personal_note,
    wrapPaperIdx: Number(row.wrap_paper_idx),
    wrapMode: row.wrap_mode,
    isOpened: Boolean(row.is_opened),
    openedAt: row.opened_at ? Number(row.opened_at) : null,
    slotIndex: Number(row.slot_index),
    createdAt: Number(row.created_at)
  };
}

export function formatNotificationRow(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    deliveryId: row.delivery_id,
    isRead: Boolean(row.is_read),
    createdAt: Number(row.created_at)
  };
}
