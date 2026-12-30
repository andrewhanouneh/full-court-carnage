-- Procedural clown wave AI and confetti-safe gadget hit handler (zero realistic harm effects).

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

Remotes.EnsureAll()
local fireRemote = Remotes.Get("FireGadget")
local confettiRemote = Remotes.Get("ConfettiBurst")
local bannerRemote = Remotes.Get("BannerMessage")

local clownsFolder = Instance.new("Folder")
clownsFolder.Name = "ActiveClowns"
clownsFolder.Parent = workspace

local activeClowns = {}
local lastFireByPlayer = {}

local function buildClownRig(typeKey, spawnPos)
	local def = Config.ClownTypes[typeKey] or Config.ClownTypes.MalletClown
	local s = def.Scale

	local model = Instance.new("Model")
	model.Name = def.Name
	model:SetAttribute("ClownType", typeKey)
	model:SetAttribute("MaxHealth", def.Health)
	model:SetAttribute("Health", def.Health)
	model:SetAttribute("Honks", def.Honks)

	local torso = Instance.new("Part")
	torso.Name = "HumanoidRootPart"
	torso.Size = Vector3.new(2.2 * s, 2.8 * s, 1.3 * s)
	torso.CFrame = CFrame.new(spawnPos + Vector3.new(0, 2.2 * s, 0))
	torso.Color = def.Color
	torso.Material = Enum.Material.SmoothPlastic
	torso.Parent = model

	local head = Instance.new("Part")
	head.Name = "Head"
	head.Shape = Enum.PartType.Ball
	head.Size = Vector3.new(1.8 * s, 1.8 * s, 1.8 * s)
	head.CFrame = torso.CFrame * CFrame.new(0, 2.2 * s, 0)
	head.Color = Color3.fromRGB(245, 240, 232)
	head.Parent = model

	local headWeld = Instance.new("WeldConstraint")
	headWeld.Part0 = torso
	headWeld.Part1 = head
	headWeld.Parent = head

	local nose = Instance.new("Part")
	nose.Name = "RedNose"
	nose.Shape = Enum.PartType.Ball
	nose.Size = Vector3.new(0.55 * s, 0.55 * s, 0.55 * s)
	nose.CFrame = head.CFrame * CFrame.new(0, 0, -0.9 * s)
	nose.Color = Color3.fromRGB(255, 30, 60)
	nose.Material = Enum.Material.Neon
	nose.CanCollide = false
	nose.Parent = model

	local noseWeld = Instance.new("WeldConstraint")
	noseWeld.Part0 = head
	noseWeld.Part1 = nose
	noseWeld.Parent = nose

	local hat = Instance.new("Part")
	hat.Name = "PartyHat"
	hat.Size = Vector3.new(1.4 * s, 1.6 * s, 1.4 * s)
	hat.CFrame = head.CFrame * CFrame.new(0, 1.4 * s, 0)
	hat.Color = def.Accent
	hat.CanCollide = false
	hat.Parent = model

	local hatWeld = Instance.new("WeldConstraint")
	hatWeld.Part0 = head
	hatWeld.Part1 = hat
	hatWeld.Parent = hat

	local hum = Instance.new("Humanoid")
	hum.WalkSpeed = def.Speed
	hum.MaxHealth = def.Health
	hum.Health = def.Health
	hum.Parent = model

	model.PrimaryPart = torso
	model.Parent = clownsFolder
	table.insert(activeClowns, { model = model, hum = hum, root = torso, def = def })
	return model
end

local function spawnConfettiPop(pos, amount)
	confettiRemote:FireAllClients(pos, amount or 28)
	for i = 1, math.min(amount or 12, 16) do
		local piece = Instance.new("Part")
		piece.Size = Vector3.new(0.55, 0.55, 0.15)
		piece.Color = Config.ConfettiColors[((i - 1) % #Config.ConfettiColors) + 1]
		piece.Material = Enum.Material.Neon
		piece.CanCollide = false
		piece.Position = pos
		piece.AssemblyLinearVelocity = Vector3.new(math.random(-22, 22), math.random(14, 34), math.random(-22, 22))
		piece.Parent = workspace
		Debris:AddItem(piece, 1.6)
	end
end

local function damageClown(entry, amount, attacker, pushDir)
	if not entry.model.Parent then
		return
	end
	local hp = (entry.model:GetAttribute("Health") or 0) - amount
	entry.model:SetAttribute("Health", hp)
	entry.hum.Health = math.max(0, hp)
	if pushDir then
		entry.root.AssemblyLinearVelocity = pushDir * 38 + Vector3.new(0, 14, 0)
	end
	if hp <= 0 then
		spawnConfettiPop(entry.root.Position, if entry.def.IsBoss then 50 else 22)
		if attacker and _G.WhymaniaAddStats then
			_G.WhymaniaAddStats(attacker, entry.def.Honks, 0, 0)
		end
		if entry.def.IsBoss then
			bannerRemote:FireAllClients("RINGMASTER DEFEATED", "+120 Honks")
		end
		entry.model:Destroy()
	end
end

local function pickSpawnPosition()
	local arena = workspace:FindFirstChild("BigTopArena")
	local folder = arena and arena:FindFirstChild("ClownSpawns")
	if folder then
		local children = folder:GetChildren()
		if #children > 0 then
			return children[math.random(1, #children)].Position
		end
	end
	return Vector3.new(math.random(-35, 35), 2, math.random(-35, 35))
end

_G.WhymaniaSpawnBoss = function()
	buildClownRig("GiantRingmaster", Vector3.new(0, 2, -26))
	bannerRemote:FireAllClients("GIANT RINGMASTER", "Boss wave has entered the tent")
end

-- Server-authoritative gadget fire
fireRemote.OnServerEvent:Connect(function(player, gadgetId, aimPos)
	local gadget = Config.GadgetById[gadgetId]
	if not gadget then
		return
	end
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if not hrp then
		return
	end
	local now = os.clock()
	if now - (lastFireByPlayer[player] or 0) < gadget.Cooldown * 0.8 then
		return
	end
	lastFireByPlayer[player] = now

	local targetPos = if typeof(aimPos) == "Vector3" then aimPos else (hrp.Position + hrp.CFrame.LookVector * gadget.Range)
	local distFromPlayer = (targetPos - hrp.Position).Magnitude
	if distFromPlayer > gadget.Range + 15 then
		local dir = (targetPos - hrp.Position).Unit
		targetPos = hrp.Position + dir * gadget.Range
	end

	spawnConfettiPop(targetPos, 10)
	for i = #activeClowns, 1, -1 do
		local entry = activeClowns[i]
		if not entry.model.Parent then
			table.remove(activeClowns, i)
		else
			local d = (entry.root.Position - targetPos).Magnitude
			if d <= gadget.SplashRadius then
				local pushDir = (entry.root.Position - hrp.Position).Unit
				damageClown(entry, gadget.Damage, player, if gadget.Id == "LeafBlower" or gadget.Id == "RefereeChicken" then pushDir else nil)
			end
		end
	end
end)

-- Wave spawning & chase loop
task.spawn(function()
	local types = { "MalletClown", "MalletClown", "UnicycleClown", "BalloonClown" }
	while true do
		task.wait(2.4)
		for i = #activeClowns, 1, -1 do
			if not activeClowns[i].model.Parent then
				table.remove(activeClowns, i)
			end
		end
		if #activeClowns < Config.Court.MaxWaveClowns and #Players:GetPlayers() > 0 then
			local key = types[math.random(1, #types)]
			buildClownRig(key, pickSpawnPosition())
		end
		for _, entry in ipairs(activeClowns) do
			local nearest = nil
			local bestDist = math.huge
			for _, player in ipairs(Players:GetPlayers()) do
				local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
				if hrp then
					local d = (hrp.Position - entry.root.Position).Magnitude
					if d < bestDist then
						bestDist = d
						nearest = hrp
					end
				end
			end
			if nearest then
				entry.hum:MoveTo(nearest.Position)
			end
		end
	end
end)
