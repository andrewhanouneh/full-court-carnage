-- Shared tuning configuration for Full Court Carnage: Confetti Edition (All Ages).
-- Court dimensions mirror CONTRACT.md scaled to Roblox studs (1 meter = 3.57 studs).

local Config = {}

Config.STUDS_PER_METER = 3.57

Config.Court = {
	Width = 16 * Config.STUDS_PER_METER,      -- ~57.1 studs
	Length = 30 * Config.STUDS_PER_METER,     -- ~107.1 studs
	RimY = 3.05 * Config.STUDS_PER_METER,     -- ~10.9 studs
	RimRadius = 1.6,
	PlayerHoopZ = -13.2 * Config.STUDS_PER_METER,
	ClownHoopZ = 13.2 * Config.STUDS_PER_METER,
	QuarterSeconds = 90,
	TotalQuarters = 4,
	MaxWaveClowns = 12,
}

Config.Colors = {
	Plum = Color3.fromRGB(43, 7, 22),
	Gold = Color3.fromRGB(255, 210, 63),
	Teal = Color3.fromRGB(46, 230, 214),
	Crimson = Color3.fromRGB(229, 18, 59),
	Cream = Color3.fromRGB(255, 243, 209),
	Hardwood = Color3.fromRGB(184, 118, 58),
}

-- Five confetti-safe gadgets (zero realistic weapons or harm effects).
Config.Gadgets = {
	{
		Id = "PieLauncher",
		Name = "Pie Launcher",
		Slot = 1,
		Damage = 55,
		Cooldown = 0.55,
		Range = 95,
		SplashRadius = 9,
		Color = Color3.fromRGB(255, 196, 220),
		Hint = "Launches frosted cream pies that pop into confetti.",
	},
	{
		Id = "BasketballBazooka",
		Name = "Basketball Bazooka",
		Slot = 2,
		Damage = 90,
		Cooldown = 0.9,
		Range = 120,
		SplashRadius = 13,
		Color = Color3.fromRGB(255, 147, 38),
		Hint = "High-bounce foam hoops ball blast.",
	},
	{
		Id = "RefereeChicken",
		Name = "Referee Chicken",
		Slot = 3,
		Damage = 45,
		Cooldown = 1.4,
		Range = 42,
		SplashRadius = 18,
		Color = Color3.fromRGB(255, 242, 154),
		Hint = "Honks a whistle cone and bounces nearby clowns away.",
	},
	{
		Id = "LeafBlower",
		Name = "Leaf Blower",
		Slot = 4,
		Damage = 18,
		Cooldown = 0.14,
		Range = 36,
		SplashRadius = 10,
		Color = Color3.fromRGB(125, 255, 214),
		Hint = "Pushes clowns back across half court in a gust of confetti.",
	},
	{
		Id = "FoamMallet",
		Name = "Foam Mallet",
		Slot = 5,
		Damage = 75,
		Cooldown = 0.45,
		Range = 14,
		SplashRadius = 8,
		Color = Color3.fromRGB(255, 66, 100),
		Hint = "Oversized squeaky circus mallet for close-range bonks.",
	},
}

Config.GadgetById = {}
for _, g in ipairs(Config.Gadgets) do
	Config.GadgetById[g.Id] = g
end

Config.ClownTypes = {
	MalletClown = {
		Name = "Mallet Clown",
		Health = 70,
		Speed = 12,
		Honks = 10,
		Scale = 1.0,
		Color = Color3.fromRGB(255, 46, 99),
		Accent = Color3.fromRGB(255, 210, 63),
	},
	UnicycleClown = {
		Name = "Unicycle Clown",
		Health = 50,
		Speed = 19,
		Honks = 14,
		Scale = 0.95,
		Color = Color3.fromRGB(46, 230, 214),
		Accent = Color3.fromRGB(255, 122, 26),
	},
	BalloonClown = {
		Name = "Balloon Clown",
		Health = 45,
		Speed = 10,
		Honks = 16,
		Scale = 1.1,
		Color = Color3.fromRGB(122, 92, 255),
		Accent = Color3.fromRGB(255, 240, 120),
	},
	GiantRingmaster = {
		Name = "Giant Ringmaster",
		Health = 650,
		Speed = 10,
		Honks = 120,
		Scale = 2.35,
		Color = Color3.fromRGB(193, 18, 31),
		Accent = Color3.fromRGB(255, 210, 63),
		IsBoss = true,
	},
}

Config.WhyEvents = {
	{ Id = "MoonGravity", Label = "MOON GRAVITY", Duration = 16, Gravity = 65 },
	{ Id = "BeachBall", Label = "GIANT BEACH BALL", Duration = 18, BallScale = 2.8 },
	{ Id = "GiantDucks", Label = "RUBBER DUCK RAIN", Duration = 12, DuckCount = 18 },
	{ Id = "ConfettiStorm", Label = "CONFETTI STORM", Duration = 14 },
	{ Id = "SpeedBoost", Label = "TRIPLE ESPRESSO", Duration = 14, WalkSpeed = 30 },
}

-- Replace 0 with your real Roblox Creator Hub GamePass / Developer Product IDs before publishing.
Config.GamePasses = {
	RingmasterVIP = { Id = 0, Name = "Ringmaster VIP Suit", PriceRobux = 299 },
	WhyWorldPack = { Id = 0, Name = "WhyWorld Cosmetics", PriceRobux = 499 },
	GoldenBallSkin = { Id = 0, Name = "Golden Hoops Skin", PriceRobux = 199 },
}

Config.DevProducts = {
	ConfettiPartyBomb = { Id = 0, Name = "Server Confetti Party", PriceRobux = 49 },
	HonkBoosterBadge = { Id = 0, Name = "Cosmetic Honk Bundle", PriceRobux = 99 },
}

Config.ConfettiColors = {
	Color3.fromRGB(255, 46, 99),
	Color3.fromRGB(255, 210, 63),
	Color3.fromRGB(46, 230, 214),
	Color3.fromRGB(122, 92, 255),
	Color3.fromRGB(255, 243, 209),
}

return Config
