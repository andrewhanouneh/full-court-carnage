-- Client UI & quick action buttons for Big Top Repo (Keyboard, Gamepad, Touch).

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))
local player = Players.LocalPlayer

local peanutRemote = Remotes.Get("FeedPeanut")
local hornRemote = Remotes.Get("HonkHorn")
local toastRemote = Remotes.Get("RepoToast")
local stateRemote = Remotes.Get("RepoState")
local receiptRemote = Remotes.Get("RepoReceipt")

local gui = Instance.new("ScreenGui")
gui.Name = "BigTopRepoHud"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local top = Instance.new("TextLabel")
top.Size = UDim2.new(0, 380, 0, 44)
top.Position = UDim2.new(0.5, -190, 0, 12)
top.BackgroundColor3 = Color3.fromRGB(43, 7, 22)
top.TextColor3 = Color3.fromRGB(255, 210, 63)
top.Font = Enum.Font.FredokaOne
top.TextSize = 20
top.Text = "SHIFT 3:00  |  0/6 LOADED  |  $0"
top.Parent = gui

local toast = Instance.new("TextLabel")
toast.Size = UDim2.new(0.7, 0, 0, 42)
toast.Position = UDim2.new(0.15, 0, 0.14, 0)
toast.BackgroundTransparency = 1
toast.TextColor3 = Color3.fromRGB(255, 243, 209)
toast.TextStrokeTransparency = 0.2
toast.Font = Enum.Font.GothamBold
toast.TextSize = 20
toast.Text = "F: Rope prop  |  E: Peanuts  |  H: Honk horn"
toast.Parent = gui

local receipt = Instance.new("Frame")
receipt.Size = UDim2.new(0, 380, 0, 320)
receipt.Position = UDim2.new(0.5, -190, 0.5, -160)
receipt.BackgroundColor3 = Color3.fromRGB(255, 248, 226)
receipt.Visible = false
receipt.Parent = gui

local receiptText = Instance.new("TextLabel")
receiptText.Size = UDim2.new(1, -24, 1, -24)
receiptText.Position = UDim2.new(0, 12, 0, 12)
receiptText.BackgroundTransparency = 1
receiptText.TextColor3 = Color3.fromRGB(30, 22, 34)
receiptText.Font = Enum.Font.Code
receiptText.TextSize = 15
receiptText.TextXAlignment = Enum.TextXAlignment.Left
receiptText.TextYAlignment = Enum.TextYAlignment.Top
receiptText.TextWrapped = true
receiptText.Parent = receipt

local function makeBtn(label, xOff, cb)
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(0, 130, 0, 44)
	b.Position = UDim2.new(1, xOff, 1, -64)
	b.BackgroundColor3 = Color3.fromRGB(255, 122, 26)
	b.TextColor3 = Color3.fromRGB(25, 12, 32)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 14
	b.Text = label
	b.MouseButton1Click:Connect(cb)
	b.Parent = gui
end

makeBtn("HONK (H)", -144, function() hornRemote:FireServer() end)
makeBtn("FEED PEANUT", -286, function() peanutRemote:FireServer() end)

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	if input.KeyCode == Enum.KeyCode.H or input.KeyCode == Enum.KeyCode.ButtonB then
		hornRemote:FireServer()
	elseif input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.ButtonY then
		peanutRemote:FireServer()
	end
end)

toastRemote.OnClientEvent:Connect(function(msg)
	toast.Text = tostring(msg)
end)

stateRemote.OnClientEvent:Connect(function(st)
	local mins = math.floor(st.time / 60)
	local secs = st.time % 60
	top.Text = string.format("SHIFT %d:%02d  |  %d/%d LOADED  |  $%d", mins, secs, st.loaded, st.total, st.gross)
end)

receiptRemote.OnClientEvent:Connect(function(r)
	local body = "BIG TOP REPO RECEIPT\n--------------------\n"
	for _, line in ipairs(r.lines or {}) do
		body ..= line .. "\n"
	end
	body ..= "--------------------\n"
	body ..= "Gross: $" .. tostring(r.gross) .. "\n"
	body ..= "Fees: -$" .. tostring(r.fees) .. "\n"
	body ..= "NET PAYOUT: $" .. tostring(r.net)
	receiptText.Text = body
	receipt.Visible = true
	task.delay(7.5, function()
		receipt.Visible = false
	end)
end)
