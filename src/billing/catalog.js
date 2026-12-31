// Canonical named Supporter Packs catalog.
// Looks only. Zero mystery boxes. Zero Honks for money. Zero gameplay stats.

export const PACKS = [
  {
    id: 'pack_ringmaster',
    title: 'Ringmaster Supporter Pack',
    price: '$4.99',
    priceCents: 499,
    steamDlcId: null,
    storeSku: 'com.fullcourtcarnage.game.pack_ringmaster',
    summary: 'Velvet ringmaster outfit, spotlight top hat, Curtain Call ball, and Opening Curtain banner.',
    items: [
      'outfit_vip_ring',
      'hat_vip_top',
      'ball_vip_velvet',
      'banner_vip_curtain',
    ],
  },
  {
    id: 'pack_whyworld',
    title: 'WhyWorld Founder Bundle',
    price: '$9.99',
    priceCents: 999,
    steamDlcId: null,
    storeSku: 'com.fullcourtcarnage.game.pack_whyworld',
    summary: 'Whymania Chrome gun finish, Showtime Gloves, Big Top Prism tracers, and Grand Finale exit effect.',
    items: [
      'gun_vip_chrome',
      'glove_vip_gold',
      'tracer_vip_prism',
      'kill_vip_fireworks',
    ],
  },
  {
    id: 'pack_founders',
    title: 'All-Access Founders Pack',
    price: '$12.99',
    priceCents: 1299,
    steamDlcId: null,
    storeSku: 'com.fullcourtcarnage.game.pack_founders',
    summary: 'Both supporter packs above plus Studio Founder outfit, Why Crown, Day One Supporter title, and Founders banner.',
    items: [
      'outfit_vip_ring',
      'hat_vip_top',
      'ball_vip_velvet',
      'banner_vip_curtain',
      'gun_vip_chrome',
      'glove_vip_gold',
      'tracer_vip_prism',
      'kill_vip_fireworks',
      'outfit_vip_founder',
      'hat_vip_crown',
      'title_vip_founder',
      'banner_vip_founder',
    ],
  },
];

export const PACK_BY_ID = Object.fromEntries(PACKS.map((p) => [p.id, p]));
export const ALL_PACK_ITEMS = [...new Set(PACKS.flatMap((p) => p.items))];
