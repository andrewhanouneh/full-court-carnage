-- Shared RemoteEvents for Big Top Repo co-op hauling.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Remotes = {}
local NAMES = {
	"GrabItem",
	"FeedPeanut",
	"HonkHorn",
	"RepoToast",
	"RepoState",
	"RepoReceipt",
}

local function getFolder()
	local f = ReplicatedStorage:FindFirstChild("BigTopRepoRemotes")
	if f then
		return f
	end
	if RunService:IsServer() then
		f = Instance.new("Folder")
		f.Name = "BigTopRepoRemotes"
		f.Parent = ReplicatedStorage
		for _, n in ipairs(NAMES) do
			local re = Instance.new("RemoteEvent")
			re.Name = n
			re.Parent = f
		end
		return f
	end
	return ReplicatedStorage:WaitForChild("BigTopRepoRemotes")
end

function Remotes.Get(name)
	local folder = getFolder()
	return folder:FindFirstChild(name) or folder:WaitForChild(name, 10)
end

function Remotes.EnsureAll()
	getFolder()
end

return Remotes
