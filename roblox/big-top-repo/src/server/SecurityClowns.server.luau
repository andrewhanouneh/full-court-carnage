-- Three patrolling circus security clowns with vision cones and horn-startle counterplay.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))
Remotes.EnsureAll()
local hornRemote = Remotes.Get("HonkHorn")
local toastRemote = Remotes.Get("RepoToast")

local guardsFolder = Instance.new("Folder")
guardsFolder.Name = "SecurityClowns"
guardsFolder.Parent = workspace

local ROUTES = {
	{ Vector3.new(-14, 3, 20), Vector3.new(14, 3, 20), Vector3.new(16, 3, 4), Vector3.new(-14, 3, 8) },
	{ Vector3.new(26, 3, 6), Vector3.new(26, 3, -14), Vector3.new(10, 3, -24), Vector3.new(10, 3, -8) },
	{ Vector3.new(-26, 3, 6), Vector3.new(-26, 3, -14), Vector3.new(-10, 3, -24), Vector3.new(-10, 3, -8) },
}

local guards = {}
local lastHorn = {}

for i, route in ipairs(ROUTES) do
	local model = Instance.new("Model")
	model.Name = "SecurityClown_" .. i

	local body = Instance.new("Part")
	body.Name = "HumanoidRootPart"
	body.Size = Vector3.new(2.4, 3.2, 1.5)
	body.CFrame = CFrame.new(route[1])
	body.Color = if i == 2 then Color3.fromRGB(106, 61, 255) else Color3.fromRGB(229, 18, 59)
	body.Parent = model

	local nose = Instance.new("Part")
	nose.Shape = Enum.PartType.Ball
	nose.Size = Vector3.new(0.8, 0.8, 0.8)
	nose.Color = Color3.fromRGB(255, 224, 122)
	nose.Material = Enum.Material.Neon
	nose.CFrame = body.CFrame * CFrame.new(0, 1.8, -1.0)
	nose.CanCollide = false
	nose.Parent = model

	local weld = Instance.new("WeldConstraint")
	weld.Part0 = body
	weld.Part1 = nose
	weld.Parent = nose

	local hum = Instance.new("Humanoid")
	hum.WalkSpeed = 11
	hum.Parent = model

	model.PrimaryPart = body
	model.Parent = guardsFolder
	table.insert(guards, { model = model, root = body, hum = hum, route = route, wp = 2, startledUntil = 0, bonkCd = 0 })
end

hornRemote.OnServerEvent:Connect(function(player)
	local now = os.clock()
	if now - (lastHorn[player] or 0) < 3.5 then
		return
	end
	lastHorn[player] = now
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not hrp then
		return
	end
	if _G.RepoAddFee then
		_G.RepoAddFee("Horn", 5)
	end
	local count = 0
	for _, g in ipairs(guards) do
		if (g.root.Position - hrp.Position).Magnitude < 28 then
			g.startledUntil = now + 3.0
			count += 1
		end
	end
	toastRemote:FireAllClients(if count > 0 then ("Honked! " .. tostring(count) .. " security clown(s) startled.") else "Honked at nothing (-$5 fee).")
end)

task.spawn(function()
	while true do
		task.wait(0.6)
		local now = os.clock()
		for _, g in ipairs(guards) do
			if now < g.startledUntil then
				g.hum.WalkSpeed = 0
			else
				local targetPlayer = nil
				local best = 20
				for _, p in ipairs(Players:GetPlayers()) do
					local hrp = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
					if hrp then
						local d = (hrp.Position - g.root.Position).Magnitude
						if d < best then
							best = d
							targetPlayer = hrp
						end
					end
				end
				if targetPlayer then
					g.hum.WalkSpeed = 14
					g.hum:MoveTo(targetPlayer.Position)
					if best < 5.5 and now > g.bonkCd then
						g.bonkCd = now + 2.5
						targetPlayer.AssemblyLinearVelocity = (targetPlayer.Position - g.root.Position).Unit * 28 + Vector3.new(0, 22, 0)
						if _G.RepoAddFee then
							_G.RepoAddFee("Bonk", 20)
						end
						toastRemote:FireAllClients("Security clown bonk! -$20 fee.")
					end
				else
					g.hum.WalkSpeed = 10
					local wp = g.route[g.wp]
					g.hum:MoveTo(wp)
					if (g.root.Position - wp).Magnitude < 5 then
						g.wp = (g.wp % #g.route) + 1
					end
				end
			end
		end
	end
end)
