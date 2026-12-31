-- Procedural circus ring, peanut cart, collapsible roof flap, and open Repo Van drop-off zone.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RepoItems = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("RepoItems"))

local old = workspace:FindFirstChild("CircusLot")
if old then
	old:Destroy()
end

local lot = Instance.new("Folder")
lot.Name = "CircusLot"
lot.Parent = workspace

local function part(name, size, cf, color, mat, parent, collide)
	local p = Instance.new("Part")
	p.Name = name
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = mat or Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = if collide == nil then true else collide
	p.Parent = parent or lot
	return p
end

-- Grass lot, circus ring floor, entrance runway
part("Grass", Vector3.new(240, 2, 240), CFrame.new(0, -1.1, 15), Color3.fromRGB(43, 74, 52), Enum.Material.Grass)
local ring = Instance.new("Part")
ring.Name = "CircusRing"
ring.Shape = Enum.PartType.Cylinder
ring.Size = Vector3.new(0.4, 96, 96)
ring.CFrame = CFrame.new(0, -0.1, 0) * CFrame.Angles(0, 0, math.rad(90))
ring.Color = Color3.fromRGB(168, 118, 72)
ring.Material = Enum.Material.WoodPlanks
ring.Anchored = true
ring.Parent = lot

part("EntranceRunway", Vector3.new(24, 0.4, 48), CFrame.new(0, -0.1, 48), Color3.fromRGB(145, 108, 76), Enum.Material.WoodPlanks)

-- Striped tent perimeter leaving a wide exit toward the van
for i = 1, 20 do
	local ang = (i / 20) * math.pi * 2
	local x = math.sin(ang) * 48
	local z = math.cos(ang) * 48
	if not (z > 35 and math.abs(x) < 18) then
		local col = if i % 2 == 0 then Color3.fromRGB(216, 48, 63) else Color3.fromRGB(255, 240, 210)
		part("TentWall_" .. i, Vector3.new(16, 22, 1.5), CFrame.new(x, 11, z) * CFrame.Angles(0, ang, 0), col, Enum.Material.Fabric)
	end
end

-- Collapsible tent roof flap linked to the TentPole
local flap = part("RoofFlap", Vector3.new(22, 1, 26), CFrame.new(20, 20, -14) * CFrame.Angles(0, 0, math.rad(-20)), Color3.fromRGB(216, 48, 63), Enum.Material.Fabric)
flap:SetAttribute("DefaultY", 20)

-- Peanut cart (players refill peanuts to bribe the Grumpy Elephant)
local cart = part("PeanutCart", Vector3.new(5, 3.6, 3.4), CFrame.new(RepoItems.PeanutCartPos), Color3.fromRGB(216, 48, 63), Enum.Material.Wood)
part("PeanutAwning", Vector3.new(5.6, 0.5, 4.0), CFrame.new(RepoItems.PeanutCartPos + Vector3.new(0, 4.2, 0)), Color3.fromRGB(255, 210, 63))
local pPrompt = Instance.new("ProximityPrompt")
pPrompt.Name = "PeanutPrompt"
pPrompt.ActionText = "Grab Peanuts"
pPrompt.ObjectText = "Peanut Cart"
pPrompt.KeyboardKeyCode = Enum.KeyCode.E
pPrompt.MaxActivationDistance = 12
pPrompt.Parent = cart

-- Open-door Repo Van & glowing green drop pad
local vanZ = RepoItems.DropZone.Z + 12
part("VanFloor", Vector3.new(14, 1, 16), CFrame.new(0, 1.6, vanZ), Color3.fromRGB(56, 64, 78), Enum.Material.Metal)
part("VanRoof", Vector3.new(14, 0.8, 16), CFrame.new(0, 11.4, vanZ), Color3.fromRGB(211, 218, 228), Enum.Material.Metal)
part("VanLeft", Vector3.new(0.8, 9.8, 16), CFrame.new(-7, 6.5, vanZ), Color3.fromRGB(232, 236, 242), Enum.Material.Metal)
part("VanRight", Vector3.new(0.8, 9.8, 16), CFrame.new(7, 6.5, vanZ), Color3.fromRGB(232, 236, 242), Enum.Material.Metal)
part("VanBack", Vector3.new(14, 9.8, 0.8), CFrame.new(0, 6.5, vanZ + 8), Color3.fromRGB(232, 236, 242), Enum.Material.Metal)
part("VanStripe", Vector3.new(14.6, 1.6, 0.6), CFrame.new(0, 10.6, vanZ - 8.1), Color3.fromRGB(255, 122, 26), Enum.Material.Neon)

local dropPad = part("DropZonePad", Vector3.new(14, 0.4, 12), CFrame.new(RepoItems.DropZone), Color3.fromRGB(123, 224, 138), Enum.Material.Neon, lot, false)
dropPad.Transparency = 0.35

-- Player spawn near the van facing the circus ring
local spawn = Instance.new("SpawnLocation")
spawn.Name = "RepoSpawn"
spawn.Size = Vector3.new(10, 1, 10)
spawn.CFrame = CFrame.new(0, 0.5, 48)
spawn.Anchored = true
spawn.Neutral = true
spawn.Color = Color3.fromRGB(255, 210, 63)
spawn.Parent = lot
