-- Canonical 6 circus repo items inspired by prototypes/big-top-repo/main.js.
-- Shared by server hauling physics and client receipt HUD.

local RepoItems = {}

RepoItems.ShiftSeconds = 180
RepoItems.DropZone = Vector3.new(0, 0.5, 62)
RepoItems.PeanutCartPos = Vector3.new(18, 2, 30)

RepoItems.List = {
	{
		Key = "Unicycle",
		Name = "Unicycle",
		BaseValue = 150,
		Mass = 1.0,
		Size = Vector3.new(2.2, 4.2, 1.4),
		Spawn = Vector3.new(0, 2.5, 28),
		Color = Color3.fromRGB(255, 210, 63),
		DamageFactor = 0.08,
		Note = "One wheel missing. Was always missing.",
	},
	{
		Key = "RingmasterHat",
		Name = "Ringmaster Hat",
		BaseValue = 400,
		Mass = 0.8,
		Size = Vector3.new(2.2, 2.0, 2.2),
		Spawn = Vector3.new(0, 3.0, -4),
		Color = Color3.fromRGB(28, 20, 48),
		DamageFactor = 0.1,
		Note = "He is just a man now.",
	},
	{
		Key = "TentPole",
		Name = "Tent Pole",
		BaseValue = 500,
		Mass = 2.6,
		Size = Vector3.new(1.5, 11.0, 1.5),
		Spawn = Vector3.new(22, 5.5, -18),
		Color = Color3.fromRGB(229, 18, 59),
		DamageFactor = 0.06,
		Note = "Tent sold separately.",
	},
	{
		Key = "Cannon",
		Name = "Cannon",
		BaseValue = 700,
		Mass = 3.2,
		Size = Vector3.new(4.2, 3.2, 5.5),
		Spawn = Vector3.new(-18, 2.2, 6),
		Color = Color3.fromRGB(60, 68, 84),
		DamageFactor = 0.11,
		Note = "Loaded. Nobody mentioned it.",
	},
	{
		Key = "GrandPiano",
		Name = "Grand Piano",
		BaseValue = 900,
		Mass = 3.8,
		Size = Vector3.new(6.2, 4.2, 3.2),
		Spawn = Vector3.new(20, 2.6, -4),
		Color = Color3.fromRGB(91, 47, 28),
		DamageFactor = 0.12,
		Note = "Tuned by the walls.",
	},
	{
		Key = "GrumpyElephant",
		Name = "Grumpy Elephant",
		BaseValue = 2000,
		Mass = 5.2,
		Size = Vector3.new(7.0, 6.2, 9.2),
		Spawn = Vector3.new(-18, 3.6, -18),
		Color = Color3.fromRGB(154, 163, 181),
		DamageFactor = 0.05,
		Note = "Ate the paperwork.",
	},
}

RepoItems.ByKey = {}
for _, item in ipairs(RepoItems.List) do
	RepoItems.ByKey[item.Key] = item
end

RepoItems.GamePasses = {
	CoopSkinPass = { Id = 0, Name = "Repo Crew Uniforms", PriceRobux = 199 },
	ExtraHornPack = { Id = 0, Name = "Comedy Horn Pack", PriceRobux = 149 },
}

return RepoItems
