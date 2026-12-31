-- MarketplaceService Gamepasses/DevProducts + safe DataStoreService persistence for Honks, dunks, and wins.
-- Zero pay-to-win mechanics; passes and dev products are cosmetic or server party effects only.

local Players = game:GetService("Players")
local DataStoreService = game:GetService("DataStoreService")
local MarketplaceService = game:GetService("MarketplaceService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

Remotes.EnsureAll()
local purchaseRemote = Remotes.Get("PurchasePack")
local confettiRemote = Remotes.Get("ConfettiBurst")
local bannerRemote = Remotes.Get("BannerMessage")

local store = nil
local okStore, errStore = pcall(function()
	store = DataStoreService:GetDataStore("WhymaniaClownHoops_v1")
end)
if not okStore then
	warn("DataStore unavailable in offline Studio test: " .. tostring(errStore))
end

local function loadProfile(player)
	local key = "u_" .. tostring(player.UserId)
	local data = { Honks = 0, Dunks = 0, Wins = 0 }
	if store then
		local ok, saved = pcall(function()
			return store:GetAsync(key)
		end)
		if ok and type(saved) == "table" then
			data.Honks = tonumber(saved.Honks) or 0
			data.Dunks = tonumber(saved.Dunks) or 0
			data.Wins = tonumber(saved.Wins) or 0
		end
	end
	return data
end

local function saveProfile(player)
	if not store then
		return
	end
	local stats = player:FindFirstChild("leaderstats")
	if not stats then
		return
	end
	local data = {
		Honks = stats:FindFirstChild("Honks") and stats.Honks.Value or 0,
		Dunks = stats:FindFirstChild("Dunks") and stats.Dunks.Value or 0,
		Wins = stats:FindFirstChild("Wins") and stats.Wins.Value or 0,
	}
	local key = "u_" .. tostring(player.UserId)
	local ok, err = pcall(function()
		store:SetAsync(key, data)
	end)
	if not ok then
		warn("Could not save profile for " .. player.Name .. ": " .. tostring(err))
	end
end

local function checkOwnedPasses(player)
	for passKey, def in pairs(Config.GamePasses) do
		if def.Id and def.Id > 0 then
			local ok, owns = pcall(function()
				return MarketplaceService:UserOwnsGamePassAsync(player.UserId, def.Id)
			end)
			if ok and owns then
				player:SetAttribute("Owns_" .. passKey, true)
			end
		end
	end
end

Players.PlayerAdded:Connect(function(player)
	local data = loadProfile(player)
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	ls.Parent = player

	for _, pair in ipairs({ { "Honks", data.Honks }, { "Dunks", data.Dunks }, { "Wins", data.Wins } }) do
		local val = Instance.new("IntValue")
		val.Name = pair[1]
		val.Value = pair[2]
		val.Parent = ls
	end
	checkOwnedPasses(player)
end)

Players.PlayerRemoving:Connect(saveProfile)

game:BindToClose(function()
	for _, player in ipairs(Players:GetPlayers()) do
		saveProfile(player)
	end
end)

_G.WhymaniaAddStats = function(player, honks, dunks, wins)
	local ls = player and player:FindFirstChild("leaderstats")
	if not ls then
		return
	end
	if honks and honks > 0 and ls:FindFirstChild("Honks") then
		ls.Honks.Value += honks
	end
	if dunks and dunks > 0 and ls:FindFirstChild("Dunks") then
		ls.Dunks.Value += dunks
	end
	if wins and wins > 0 and ls:FindFirstChild("Wins") then
		ls.Wins.Value += wins
	end
end

purchaseRemote.OnServerEvent:Connect(function(player, packKey)
	local def = Config.GamePasses[packKey]
	if def and def.Id and def.Id > 0 then
		MarketplaceService:PromptGamePassPurchase(player, def.Id)
		return
	end
	bannerRemote:FireClient(player, "SHOP PREVIEW", "Set GamePass IDs in Config.luau before publishing.")
end)

MarketplaceService.ProcessReceipt = function(receiptInfo)
	local player = Players:GetPlayerByUserId(receiptInfo.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	if Config.DevProducts.ConfettiPartyBomb.Id > 0 and receiptInfo.ProductId == Config.DevProducts.ConfettiPartyBomb.Id then
		confettiRemote:FireAllClients(Vector3.new(0, 8, 0), 80)
		bannerRemote:FireAllClients("CONFETTI PARTY", player.DisplayName .. " threw a party")
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	if Config.DevProducts.HonkBoosterBadge.Id > 0 and receiptInfo.ProductId == Config.DevProducts.HonkBoosterBadge.Id then
		_G.WhymaniaAddStats(player, 250, 0, 0)
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
