-- Shared RemoteEvent / RemoteFunction definitions for Clown Hoops.
-- Server creates instances; client waits cleanly with Get().

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Remotes = {}

local EVENT_NAMES = {
	"FireGadget",
	"ShootBall",
	"DunkRequest",
	"PressWhyButton",
	"MatchState",
	"PurchasePack",
	"ConfettiBurst",
	"BannerMessage",
}

local function getFolder()
	local existing = ReplicatedStorage:FindFirstChild("WhymaniaRemotes")
	if existing then
		return existing
	end
	if RunService:IsServer() then
		local folder = Instance.new("Folder")
		folder.Name = "WhymaniaRemotes"
		folder.Parent = ReplicatedStorage
		for _, name in ipairs(EVENT_NAMES) do
			local re = Instance.new("RemoteEvent")
			re.Name = name
			re.Parent = folder
		end
		return folder
	end
	return ReplicatedStorage:WaitForChild("WhymaniaRemotes")
end

function Remotes.Get(name)
	local folder = getFolder()
	local remote = folder:FindFirstChild(name)
	if not remote then
		remote = folder:WaitForChild(name, 10)
	end
	return remote
end

function Remotes.EnsureAll()
	getFolder()
end

return Remotes
