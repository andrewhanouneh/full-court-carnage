-- Multi-player RopeConstraint hauling physics, condition damage, elephant peanut bribes, and van delivery.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local RepoItems = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("RepoItems"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

Remotes.EnsureAll()
local grabRemote = Remotes.Get("GrabItem")
local peanutRemote = Remotes.Get("FeedPeanut")
local toastRemote = Remotes.Get("RepoToast")

local propsFolder = Instance.new("Folder")
propsFolder.Name = "RepoProps"
propsFolder.Parent = workspace

local itemsState = {}
local playerPeanuts = {}
local playerRopeByItem = {}

local function spawnProp(def)
	local part = Instance.new("Part")
	part.Name = def.Key
	part.Size = def.Size
	part.CFrame = CFrame.new(def.Spawn)
	part.Color = def.Color
	part.Material = Enum.Material.SmoothPlastic
	part.CustomPhysicalProperties = PhysicalProperties.new(def.Mass, 0.65, 0.25, 1, 1)
	part:SetAttribute("Value", def.BaseValue)
	part:SetAttribute("BaseValue", def.BaseValue)
	part:SetAttribute("Delivered", false)
	part:SetAttribute("CalmTimer", 0)
	part.Parent = propsFolder

	local att = Instance.new("Attachment")
	att.Name = "RopeHook"
	att.Parent = part

	local prompt = Instance.new("ProximityPrompt")
	prompt.Name = "HaulPrompt"
	prompt.ActionText = "Attach Rope"
	prompt.ObjectText = def.Name .. " ($" .. tostring(def.BaseValue) .. ")"
	prompt.KeyboardKeyCode = Enum.KeyCode.F
	prompt.MaxActivationDistance = 12
	prompt.Parent = part

	local st = {
		def = def,
		part = part,
		att = att,
		value = def.BaseValue,
		delivered = false,
		moved = false,
		calmTimer = 0,
		lastBump = 0,
		pullers = {},
	}
	itemsState[def.Key] = st

	prompt.Triggered:Connect(function(player)
		if _G.RepoToggleGrab then
			_G.RepoToggleGrab(player, def.Key)
		end
	end)

	part.Touched:Connect(function(hit)
		if st.delivered or not st.moved then
			return
		end
		if hit:IsDescendantOf(propsFolder) or hit.Name == "DropZonePad" or hit.Name == "CircusRing" or hit.Name == "EntranceRunway" then
			return
		end
		local speed = part.AssemblyLinearVelocity.Magnitude
		local now = os.clock()
		if speed > 9 and now - st.lastBump > 0.8 then
			st.lastBump = now
			local loss = math.min(st.value * 0.4, st.def.BaseValue * st.def.DamageFactor)
			st.value = math.max(20, math.floor(st.value - loss))
			part:SetAttribute("Value", st.value)
			toastRemote:FireAllClients(def.Name .. " bumped: -$" .. tostring(math.floor(loss)) .. " condition")
			if def.Key == "Cannon" then
				local push = Vector3.new(math.random(-28, 28), 46, math.random(-28, 28))
				part.AssemblyLinearVelocity = push
				if _G.RepoAddFee then
					_G.RepoAddFee("CannonLaunch", 35)
				end
				toastRemote:FireAllClients("The cannon just fired itself!")
			end
		end
	end)
end

local function detachPlayer(player)
	local existing = playerRopeByItem[player]
	if existing then
		local st = itemsState[existing.key]
		if st then
			st.pullers[player] = nil
		end
		if existing.rope then
			existing.rope:Destroy()
		end
		if existing.att then
			existing.att:Destroy()
		end
		playerRopeByItem[player] = nil
	end
end

local function toggleGrab(player, key)
	local st = itemsState[key]
	if not st or st.delivered then
		return
	end
	if playerRopeByItem[player] and playerRopeByItem[player].key == key then
		detachPlayer(player)
		toastRemote:FireClient(player, "Released " .. st.def.Name)
		return
	end
	detachPlayer(player)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if not hrp then
		return
	end
	local playerAtt = Instance.new("Attachment")
	playerAtt.Name = "RepoPullerAtt"
	playerAtt.Parent = hrp

	local rope = Instance.new("RopeConstraint")
	rope.Attachment0 = playerAtt
	rope.Attachment1 = st.att
	rope.Length = 10
	rope.Visible = true
	rope.Thickness = 0.22
	rope.Color = BrickColor.new("Daisy orange")
	rope.Parent = st.part

	st.pullers[player] = true
	playerRopeByItem[player] = { key = key, rope = rope, att = playerAtt }

	if not st.moved then
		st.moved = true
		toastRemote:FireAllClients(st.def.Name .. ": " .. st.def.Note)
		if key == "TentPole" then
			local lot = workspace:FindFirstChild("CircusLot")
			local flap = lot and lot:FindFirstChild("RoofFlap")
			if flap then
				flap.CFrame = CFrame.new(20, 4.5, -14) * CFrame.Angles(0, 0, math.rad(-58))
				if _G.RepoAddFee then
					_G.RepoAddFee("TentPartial", 60)
				end
				toastRemote:FireAllClients("Uh oh. That pole was holding up the roof.")
			end
		end
	end
end

_G.RepoToggleGrab = toggleGrab
_G.RepoItemsState = itemsState

local function resetAllItems()
	for player in pairs(playerRopeByItem) do
		detachPlayer(player)
	end
	for _, child in ipairs(propsFolder:GetChildren()) do
		child:Destroy()
	end
	table.clear(itemsState)
	for _, def in ipairs(RepoItems.List) do
		spawnProp(def)
	end
end
_G.RepoResetItems = resetAllItems
resetAllItems()

-- Peanut cart refills
task.spawn(function()
	local lot = workspace:WaitForChild("CircusLot")
	local cart = lot:WaitForChild("PeanutCart")
	local prompt = cart:WaitForChild("PeanutPrompt")
	prompt.Triggered:Connect(function(player)
		playerPeanuts[player] = 3
		toastRemote:FireClient(player, "Grabbed 3 peanuts for the elephant.")
	end)
end)

grabRemote.OnServerEvent:Connect(toggleGrab)

peanutRemote.OnServerEvent:Connect(function(player)
	local count = playerPeanuts[player] or 0
	if count <= 0 then
		toastRemote:FireClient(player, "No peanuts. Visit the red peanut cart!")
		return
	end
	local el = itemsState.GrumpyElephant
	if el and not el.delivered then
		playerPeanuts[player] = count - 1
		el.calmTimer = 15
		el.part:SetAttribute("CalmTimer", 15)
		if _G.RepoAddFee then
			_G.RepoAddFee("Peanuts", 4)
		end
		toastRemote:FireAllClients("The elephant approves! 15 seconds of cooperation.")
	end
end)

Players.PlayerRemoving:Connect(function(player)
	detachPlayer(player)
	playerPeanuts[player] = nil
end)

-- Cooperative pull assist & drop-zone delivery detection
RunService.Heartbeat:Connect(function(dt)
	for _, st in pairs(itemsState) do
		if not st.delivered then
			if st.calmTimer > 0 then
				st.calmTimer = math.max(0, st.calmTimer - dt)
				st.part:SetAttribute("CalmTimer", st.calmTimer)
			end
			local count = 0
			local pullDir = Vector3.zero
			for player in pairs(st.pullers) do
				local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
				if hrp then
					count += 1
					pullDir += (hrp.Position - st.part.Position)
				end
			end
			if count > 0 and pullDir.Magnitude > 2 then
				local speedScale = 1 + (count - 1) * 0.55
				if st.def.Key == "GrumpyElephant" and st.calmTimer <= 0 then
					speedScale *= 0.45
				end
				local flatDir = Vector3.new(pullDir.X, 0, pullDir.Z).Unit
				st.part.AssemblyLinearVelocity = st.part.AssemblyLinearVelocity:Lerp(flatDir * (14 * speedScale / math.sqrt(st.def.Mass)), math.min(1, dt * 3))
			end
			if (st.part.Position - RepoItems.DropZone).Magnitude < 10.5 then
				st.delivered = true
				st.part:SetAttribute("Delivered", true)
				for player in pairs(st.pullers) do
					detachPlayer(player)
				end
				st.part.Anchored = true
				st.part.Transparency = 0.65
				if _G.RepoItemDelivered then
					_G.RepoItemDelivered(st.def.Name, st.value)
				end
			end
		end
	end
end)
