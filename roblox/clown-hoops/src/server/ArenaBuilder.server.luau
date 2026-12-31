-- Procedural Big Top circus basketball court builder.
-- Runs once on server boot and tags spawn points, rims, trampolines, and the center WHY Button.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local court = Config.Court
local colors = Config.Colors

local oldArena = workspace:FindFirstChild("BigTopArena")
if oldArena then
	oldArena:Destroy()
end

local arena = Instance.new("Folder")
arena.Name = "BigTopArena"
arena.Parent = workspace

local function makePart(name, size, cf, color, material, parent, canCollide)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = if canCollide == nil then true else canCollide
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent or arena
	return p
end

-- Ground & hardwood court
makePart("OuterGround", Vector3.new(260, 2, 260), CFrame.new(0, -1.2, 0), colors.Plum, Enum.Material.Slate)
makePart("CourtFloor", Vector3.new(court.Width, 1, court.Length), CFrame.new(0, -0.5, 0), colors.Hardwood, Enum.Material.WoodPlanks)

-- Painted court lines
makePart("HalfCourtLine", Vector3.new(court.Width, 0.08, 0.6), CFrame.new(0, 0.04, 0), colors.Cream, Enum.Material.Neon, arena, false)
makePart("SideLeft", Vector3.new(0.6, 0.08, court.Length), CFrame.new(-court.Width / 2, 0.04, 0), colors.Gold, Enum.Material.Neon, arena, false)
makePart("SideRight", Vector3.new(0.6, 0.08, court.Length), CFrame.new(court.Width / 2, 0.04, 0), colors.Gold, Enum.Material.Neon, arena, false)
makePart("BaseNorth", Vector3.new(court.Width, 0.08, 0.6), CFrame.new(0, 0.04, court.PlayerHoopZ - 6), colors.Teal, Enum.Material.Neon, arena, false)
makePart("BaseSouth", Vector3.new(court.Width, 0.08, 0.6), CFrame.new(0, 0.04, court.ClownHoopZ + 6), colors.Crimson, Enum.Material.Neon, arena, false)

-- Center logo circle
local centerDisc = Instance.new("Part")
centerDisc.Name = "CenterCircle"
centerDisc.Shape = Enum.PartType.Cylinder
centerDisc.Size = Vector3.new(0.1, 14, 14)
centerDisc.CFrame = CFrame.new(0, 0.04, 0) * CFrame.Angles(0, 0, math.rad(90))
centerDisc.Color = colors.Crimson
centerDisc.Material = Enum.Material.SmoothPlastic
centerDisc.Anchored = true
centerDisc.CanCollide = false
centerDisc.Parent = arena

-- Center-court glowing red WHY Button pedestal
local whyPedestal = makePart("WhyPedestal", Vector3.new(4, 2.2, 4), CFrame.new(0, 1.1, 0), Color3.fromRGB(28, 22, 40), Enum.Material.Metal)
local whyButton = Instance.new("Part")
whyButton.Name = "WhyButton"
whyButton.Shape = Enum.PartType.Cylinder
whyButton.Size = Vector3.new(0.7, 3.0, 3.0)
whyButton.CFrame = CFrame.new(0, 2.55, 0) * CFrame.Angles(0, 0, math.rad(90))
whyButton.Color = Color3.fromRGB(255, 34, 68)
whyButton.Material = Enum.Material.Neon
whyButton.Anchored = true
whyButton.Parent = arena

local whyPrompt = Instance.new("ProximityPrompt")
whyPrompt.Name = "WhyPrompt"
whyPrompt.ActionText = "PRESS WHY"
whyPrompt.ObjectText = "Chaos Button"
whyPrompt.KeyboardKeyCode = Enum.KeyCode.E
whyPrompt.HoldDuration = 0
whyPrompt.MaxActivationDistance = 12
whyPrompt.Parent = whyButton

-- Backboards, rims, and scoring triggers
local function buildHoop(name, zPos, sideSign, accentColor)
	local model = Instance.new("Model")
	model.Name = name
	model.Parent = arena

	local poleZ = zPos + sideSign * 7.5
	makePart("Pole", Vector3.new(1.2, court.RimY + 3, 1.2), CFrame.new(0, (court.RimY + 3) / 2, poleZ), Color3.fromRGB(50, 56, 72), Enum.Material.Metal, model)
	makePart("Arm", Vector3.new(1.0, 1.0, 6.2), CFrame.new(0, court.RimY + 1.4, zPos + sideSign * 4.4), Color3.fromRGB(70, 78, 96), Enum.Material.Metal, model)
	makePart("Backboard", Vector3.new(10, 6.5, 0.5), CFrame.new(0, court.RimY + 2.5, zPos + sideSign * 2.1), Color3.fromRGB(240, 248, 255), Enum.Material.Glass, model).Transparency = 0.25
	makePart("RimGlow", Vector3.new(4.4, 0.35, 4.4), CFrame.new(0, court.RimY, zPos), accentColor, Enum.Material.Neon, model, false)

	local sensor = makePart("ScoreZone", Vector3.new(3.6, 1.8, 3.6), CFrame.new(0, court.RimY - 0.8, zPos), accentColor, Enum.Material.SmoothPlastic, model, false)
	sensor.Transparency = 1
	return model
end

buildHoop("PlayerHoop", court.PlayerHoopZ, -1, colors.Teal)
buildHoop("ClownHoop", court.ClownHoopZ, 1, colors.Crimson)

-- Striped circus tent ring wall + string lights
local wallCount = 24
local radius = 78
for i = 1, wallCount do
	local ang = (i / wallCount) * math.pi * 2
	local x = math.sin(ang) * radius
	local z = math.cos(ang) * radius
	local col = if i % 2 == 0 then colors.Crimson else colors.Cream
	local cf = CFrame.new(x, 16, z) * CFrame.Angles(0, ang, 0)
	makePart("TentPanel_" .. i, Vector3.new(21, 32, 1.2), cf, col, Enum.Material.Fabric)

	local bulb = Instance.new("Part")
	bulb.Name = "StringBulb_" .. i
	bulb.Shape = Enum.PartType.Ball
	bulb.Size = Vector3.new(1.5, 1.5, 1.5)
	bulb.Position = Vector3.new(math.sin(ang) * (radius - 2.5), 29, math.cos(ang) * (radius - 2.5))
	bulb.Color = if i % 2 == 0 then colors.Gold else colors.Cream
	bulb.Material = Enum.Material.Neon
	bulb.Anchored = true
	bulb.CanCollide = false
	bulb.Parent = arena
end

-- Four corner trampolines for super dunks
local padCoords = {
	Vector3.new(-22, 0.5, -28),
	Vector3.new(22, 0.5, -28),
	Vector3.new(-22, 0.5, 16),
	Vector3.new(22, 0.5, 16),
}
for i, pos in ipairs(padCoords) do
	local pad = makePart("Trampoline_" .. i, Vector3.new(6, 0.7, 6), CFrame.new(pos), colors.Teal, Enum.Material.Neon)
	pad.Touched:Connect(function(hit)
		local character = hit.Parent
		local hrp = character and character:FindFirstChild("HumanoidRootPart")
		if hrp and hrp.AssemblyLinearVelocity.Y < 45 then
			hrp.AssemblyLinearVelocity = Vector3.new(hrp.AssemblyLinearVelocity.X, 78, hrp.AssemblyLinearVelocity.Z)
		end
	end)
end

-- Player spawn
local spawn = Instance.new("SpawnLocation")
spawn.Name = "CourtSpawn"
spawn.Size = Vector3.new(8, 1, 8)
spawn.CFrame = CFrame.new(0, 0.5, 22)
spawn.Anchored = true
spawn.Neutral = true
spawn.Transparency = 0.6
spawn.Color = colors.Gold
spawn.Parent = arena

-- Clown wave spawn markers
local spawnsFolder = Instance.new("Folder")
spawnsFolder.Name = "ClownSpawns"
spawnsFolder.Parent = arena
for i = 1, 8 do
	local ang = (i / 8) * math.pi * 2
	local marker = makePart("Spawn_" .. i, Vector3.new(2, 0.3, 2), CFrame.new(math.sin(ang) * 44, 0.2, math.cos(ang) * 44), colors.Crimson, Enum.Material.Neon, spawnsFolder, false)
	marker.Transparency = 0.85
end
