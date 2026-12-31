-- Server-authoritative basketball physics, quarter timer, scoring, and WHY Button chaos events.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Debris = game:GetService("Debris")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

Remotes.EnsureAll()

local matchStateRemote = Remotes.Get("MatchState")
local shootRemote = Remotes.Get("ShootBall")
local dunkRemote = Remotes.Get("DunkRequest")
local whyRemote = Remotes.Get("PressWhyButton")
local bannerRemote = Remotes.Get("BannerMessage")
local confettiRemote = Remotes.Get("ConfettiBurst")

local State = {
	Quarter = 1,
	Clock = Config.Court.QuarterSeconds,
	HomeScore = 0,
	ClownScore = 0,
	ActiveEvent = nil,
	WhyCooldown = 0,
}

local function broadcastState()
	matchStateRemote:FireAllClients({
		quarter = State.Quarter,
		clock = math.max(0, math.ceil(State.Clock)),
		home = State.HomeScore,
		clowns = State.ClownScore,
		event = State.ActiveEvent,
		whyCooldown = math.max(0, math.ceil(State.WhyCooldown)),
	})
end

-- Create the main glowing court basketball
local function createBasketball()
	local old = workspace:FindFirstChild("CourtBall")
	if old then
		old:Destroy()
	end
	local ball = Instance.new("Part")
	ball.Name = "CourtBall"
	ball.Shape = Enum.PartType.Ball
	ball.Size = Vector3.new(2.2, 2.2, 2.2)
	ball.CFrame = CFrame.new(0, 8, 0)
	ball.Color = Color3.fromRGB(255, 130, 30)
	ball.Material = Enum.Material.SmoothPlastic
	ball.CustomPhysicalProperties = PhysicalProperties.new(0.8, 0.4, 0.85, 1, 1)
	ball.Parent = workspace
	return ball
end

local ball = createBasketball()
local lastShooter = nil
local shotDebounce = 0

local function awardPoints(player, pts, label)
	State.HomeScore += pts
	if player and _G.WhymaniaAddStats then
		_G.WhymaniaAddStats(player, pts * 12, if label == "SLAM DUNK" then 1 else 0, 0)
	end
	local hoopPos = Vector3.new(0, Config.Court.RimY, Config.Court.PlayerHoopZ)
	confettiRemote:FireAllClients(hoopPos, 35)
	bannerRemote:FireAllClients(label, "+" .. tostring(pts) .. " POINTS")
	broadcastState()
end

-- Wire rim score sensor on player's target hoop
task.spawn(function()
	local arena = workspace:WaitForChild("BigTopArena")
	local hoop = arena:WaitForChild("PlayerHoop")
	local sensor = hoop:WaitForChild("ScoreZone")
	sensor.Touched:Connect(function(hit)
		if hit == ball and os.clock() > shotDebounce then
			shotDebounce = os.clock() + 1.1
			local pts = 2
			local label = "BUCKET"
			if lastShooter and lastShooter.Character and lastShooter.Character:FindFirstChild("HumanoidRootPart") then
				local dist = (lastShooter.Character.HumanoidRootPart.Position - Vector3.new(0, 0, Config.Court.PlayerHoopZ)).Magnitude
				if dist > 38 then
					pts = 3
					label = "THREE POINTER"
				end
			end
			awardPoints(lastShooter, pts, label)
			task.delay(0.8, function()
				ball.CFrame = CFrame.new(0, 6, 4)
				ball.AssemblyLinearVelocity = Vector3.zero
			end)
		end
	end)

	-- Wire center-court WHY Button ProximityPrompt
	local whyButton = arena:WaitForChild("WhyButton")
	local prompt = whyButton:WaitForChild("WhyPrompt")
	prompt.Triggered:Connect(function(player)
		if _G.WhymaniaTriggerWhy then
			_G.WhymaniaTriggerWhy(player)
		end
	end)
end)

-- Jump shot request with client timing meter accuracy (0..1, 0.8 is green window)
shootRemote.OnServerEvent:Connect(function(player, timingAccuracy)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if not hrp then
		return
	end
	if type(timingAccuracy) ~= "number" or timingAccuracy ~= timingAccuracy then
		return
	end
	local acc = math.clamp(timingAccuracy, 0, 1)
	local errorAmount = math.abs(acc - 0.8)
	lastShooter = player

	local origin = hrp.Position + Vector3.new(0, 3.2, 0)
	local target = Vector3.new(0, Config.Court.RimY + 1.4, Config.Court.PlayerHoopZ)
	if errorAmount > 0.14 then
		target += Vector3.new((math.random() - 0.5) * 6, 0, (math.random() - 0.5) * 4)
	end

	ball.CFrame = CFrame.new(origin)
	local flight = 0.95
	local gravity = workspace.Gravity
	local delta = target - origin
	local vx = delta.X / flight
	local vz = delta.Z / flight
	local vy = (delta.Y + 0.5 * gravity * flight * flight) / flight
	ball.AssemblyLinearVelocity = Vector3.new(vx, vy, vz)
	if errorAmount <= 0.1 then
		bannerRemote:FireClient(player, "PERFECT RELEASE", "Swish bonus ready")
	end
end)

-- Close-range dunk request
dunkRemote.OnServerEvent:Connect(function(player)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if not hrp then
		return
	end
	local rimPos = Vector3.new(0, Config.Court.RimY, Config.Court.PlayerHoopZ)
	if (hrp.Position - rimPos).Magnitude > 28 then
		return
	end
	lastShooter = player
	shotDebounce = os.clock() + 1.2
	hrp.CFrame = CFrame.new(0, Config.Court.RimY + 1.0, Config.Court.PlayerHoopZ + 2.5)
	awardPoints(player, 2, "SLAM DUNK")
	task.delay(0.3, function()
		ball.CFrame = CFrame.new(0, 3, Config.Court.PlayerHoopZ + 5)
		ball.AssemblyLinearVelocity = Vector3.new(0, 10, 8)
	end)
end)

local function triggerWhy(player)
	if State.WhyCooldown > 0 then
		return
	end
	local ev = Config.WhyEvents[math.random(1, #Config.WhyEvents)]
	State.ActiveEvent = ev.Label
	State.WhyCooldown = ev.Duration + 6
	local who = if player then player.DisplayName else "The Crowd"
	bannerRemote:FireAllClients(ev.Label, who .. " pressed the WHY Button")
	confettiRemote:FireAllClients(Vector3.new(0, 6, 0), 50)

	if ev.Id == "MoonGravity" then
		workspace.Gravity = ev.Gravity
	elseif ev.Id == "BeachBall" then
		ball.Size = Vector3.new(2.2, 2.2, 2.2) * ev.BallScale
	elseif ev.Id == "GiantDucks" then
		for i = 1, ev.DuckCount do
			local duck = Instance.new("Part")
			duck.Name = "RubberDuck"
			duck.Size = Vector3.new(2.8, 2.2, 3.6)
			duck.Color = Color3.fromRGB(255, 214, 10)
			duck.Position = Vector3.new(math.random(-26, 26), 28 + i * 2, math.random(-36, 36))
			duck.Parent = workspace
			Debris:AddItem(duck, 12)
		end
	elseif ev.Id == "SpeedBoost" then
		for _, p in ipairs(Players:GetPlayers()) do
			local hum = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
			if hum then
				hum.WalkSpeed = ev.WalkSpeed
			end
		end
	end

	task.delay(ev.Duration, function()
		workspace.Gravity = 196.2
		ball.Size = Vector3.new(2.2, 2.2, 2.2)
		for _, p in ipairs(Players:GetPlayers()) do
			local hum = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
			if hum then
				hum.WalkSpeed = 16
			end
		end
		if State.ActiveEvent == ev.Label then
			State.ActiveEvent = nil
		end
		broadcastState()
	end)
	broadcastState()
end

_G.WhymaniaTriggerWhy = triggerWhy
whyRemote.OnServerEvent:Connect(triggerWhy)

-- Expose quarter getter for ClownAI boss spawns
_G.WhymaniaState = State

-- Main quarter clock loop
task.spawn(function()
	while true do
		task.wait(1)
		State.Clock -= 1
		if State.WhyCooldown > 0 then
			State.WhyCooldown -= 1
		end
		if State.Clock <= 0 then
			if State.Quarter >= Config.Court.TotalQuarters then
				local winner = if State.HomeScore >= State.ClownScore then "YOU WIN" else "CLOWNS WIN"
				bannerRemote:FireAllClients(winner, "Final " .. State.HomeScore .. " to " .. State.ClownScore)
				for _, p in ipairs(Players:GetPlayers()) do
					if State.HomeScore >= State.ClownScore and _G.WhymaniaAddStats then
						_G.WhymaniaAddStats(p, 50, 0, 1)
					end
				end
				task.wait(5)
				State.Quarter = 1
				State.HomeScore = 0
				State.ClownScore = 0
				State.Clock = Config.Court.QuarterSeconds
			else
				State.Quarter += 1
				State.Clock = Config.Court.QuarterSeconds
				bannerRemote:FireAllClients("QUARTER " .. State.Quarter, "Watch out for the clowns")
				if State.Quarter == 4 and _G.WhymaniaSpawnBoss then
					_G.WhymaniaSpawnBoss()
				end
			end
		end
		broadcastState()
	end
end)
