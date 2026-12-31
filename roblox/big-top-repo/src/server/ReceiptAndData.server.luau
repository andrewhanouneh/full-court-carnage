-- End-of-shift itemized comedy receipt, career DataStoreService persistence, and GamePass checks.

local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local MarketplaceService = game:GetService("MarketplaceService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local RepoItems = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("RepoItems"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

Remotes.EnsureAll()
local stateRemote = Remotes.Get("RepoState")
local receiptRemote = Remotes.Get("RepoReceipt")
local toastRemote = Remotes.Get("RepoToast")

local store = nil
pcall(function()
	store = DataStoreService:GetDataStore("WhymaniaBigTopRepo_v1")
end)

local shiftTime = RepoItems.ShiftSeconds
local delivered = {}
local gross = 0
local fees = { Horn = 0, Peanuts = 0, Bonk = 0, CannonLaunch = 0, TentPartial = 0 }

local function saveCareerCash(player, delta)
	if not delta or delta <= 0 then
		return
	end
	local ls = player:FindFirstChild("leaderstats")
	if ls and ls:FindFirstChild("Cash") then
		ls.Cash.Value += delta
		if store then
			pcall(function()
				store:SetAsync("u_" .. tostring(player.UserId), ls.Cash.Value)
			end)
		end
	end
end

Players.PlayerAdded:Connect(function(player)
	local cash = 0
	if store then
		local ok, saved = pcall(function()
			return store:GetAsync("u_" .. tostring(player.UserId))
		end)
		if ok and tonumber(saved) then
			cash = tonumber(saved)
		end
	end
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	ls.Parent = player

	local val = Instance.new("IntValue")
	val.Name = "Cash"
	val.Value = cash
	val.Parent = ls

	for passKey, def in pairs(RepoItems.GamePasses) do
		if def.Id > 0 then
			pcall(function()
				if MarketplaceService:UserOwnsGamePassAsync(player.UserId, def.Id) then
					player:SetAttribute("Owns_" .. passKey, true)
				end
			end)
		end
	end
end)

_G.RepoAddFee = function(kind, amount)
	if fees[kind] ~= nil then
		fees[kind] += amount
	end
end

local function finishShift()
	local totalFees = 0
	for _, amount in pairs(fees) do
		totalFees += amount
	end
	local net = math.max(0, gross - totalFees)
	local lines = {}
	for _, entry in ipairs(delivered) do
		table.insert(lines, entry.name .. ": +$" .. tostring(entry.value))
	end
	if fees.Horn > 0 then table.insert(lines, "Horn noise fee: -$" .. tostring(fees.Horn)) end
	if fees.Peanuts > 0 then table.insert(lines, "Peanut bribes: -$" .. tostring(fees.Peanuts)) end
	if fees.Bonk > 0 then table.insert(lines, "Clown contact fee: -$" .. tostring(fees.Bonk)) end
	if fees.CannonLaunch > 0 then table.insert(lines, "Unplanned flight fee: -$" .. tostring(fees.CannonLaunch)) end
	if fees.TentPartial > 0 then table.insert(lines, "Tent, partial: -$" .. tostring(fees.TentPartial)) end

	receiptRemote:FireAllClients({
		gross = gross,
		fees = totalFees,
		net = net,
		lines = lines,
	})
	for _, player in ipairs(Players:GetPlayers()) do
		saveCareerCash(player, net)
	end

	task.wait(8)
	shiftTime = RepoItems.ShiftSeconds
	gross = 0
	table.clear(delivered)
	for k in pairs(fees) do
		fees[k] = 0
	end
	if _G.RepoResetItems then
		_G.RepoResetItems()
	end
end

_G.RepoItemDelivered = function(name, value)
	table.insert(delivered, { name = name, value = value })
	gross += value
	toastRemote:FireAllClients(name .. " loaded into the van! +$" .. tostring(value))
	if #delivered >= #RepoItems.List then
		task.spawn(finishShift)
	end
end

task.spawn(function()
	while true do
		task.wait(1)
		shiftTime -= 1
		stateRemote:FireAllClients({
			time = math.max(0, shiftTime),
			loaded = #delivered,
			total = #RepoItems.List,
			gross = gross,
		})
		if shiftTime <= 0 then
			finishShift()
		end
	end
end)
