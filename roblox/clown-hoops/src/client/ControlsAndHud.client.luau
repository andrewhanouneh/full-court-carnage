-- Client HUD & input controller supporting Keyboard/Mouse, Xbox/PlayStation Gamepad, and Mobile Touch.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))
local Remotes = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Remotes"))

local player = Players.LocalPlayer
local mouse = player:GetMouse()

local fireRemote = Remotes.Get("FireGadget")
local shootRemote = Remotes.Get("ShootBall")
local dunkRemote = Remotes.Get("DunkRequest")
local whyRemote = Remotes.Get("PressWhyButton")
local matchStateRemote = Remotes.Get("MatchState")
local bannerRemote = Remotes.Get("BannerMessage")
local purchaseRemote = Remotes.Get("PurchasePack")

local selectedSlot = 1
local charging = false
local chargeValue = 0

-- Build lightweight circus HUD
local gui = Instance.new("ScreenGui")
gui.Name = "ClownHoopsHud"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local scoreBar = Instance.new("TextLabel")
scoreBar.Size = UDim2.new(0, 320, 0, 44)
scoreBar.Position = UDim2.new(0.5, -160, 0, 12)
scoreBar.BackgroundColor3 = Config.Colors.Plum
scoreBar.TextColor3 = Config.Colors.Gold
scoreBar.Font = Enum.Font.FredokaOne
scoreBar.TextSize = 22
scoreBar.Text = "YOU 0  |  Q1 1:30  |  CLOWNS 0"
scoreBar.Parent = gui

local banner = Instance.new("TextLabel")
banner.Size = UDim2.new(0.6, 0, 0, 56)
banner.Position = UDim2.new(0.2, 0, 0.16, 0)
banner.BackgroundTransparency = 1
banner.TextColor3 = Config.Colors.Teal
banner.TextStrokeTransparency = 0.2
banner.Font = Enum.Font.FredokaOne
banner.TextSize = 30
banner.Text = ""
banner.Parent = gui

local meterBg = Instance.new("Frame")
meterBg.Size = UDim2.new(0, 26, 0, 160)
meterBg.Position = UDim2.new(0.5, 110, 0.5, -80)
meterBg.BackgroundColor3 = Color3.fromRGB(20, 10, 38)
meterBg.Visible = false
meterBg.Parent = gui

local meterGreen = Instance.new("Frame")
meterGreen.Size = UDim2.new(1, 0, 0.16, 0)
meterGreen.Position = UDim2.new(0, 0, 0.12, 0)
meterGreen.BackgroundColor3 = Color3.fromRGB(61, 255, 110)
meterGreen.Parent = meterBg

local meterFill = Instance.new("Frame")
meterFill.Size = UDim2.new(1, 0, 0, 0)
meterFill.Position = UDim2.new(0, 0, 1, 0)
meterFill.AnchorPoint = Vector2.new(0, 1)
meterFill.BackgroundColor3 = Config.Colors.Gold
meterFill.Parent = meterBg

local hotbar = Instance.new("Frame")
hotbar.Size = UDim2.new(0, 540, 0, 54)
hotbar.Position = UDim2.new(0.5, -270, 1, -68)
hotbar.BackgroundTransparency = 1
hotbar.Parent = gui

local layout = Instance.new("UIListLayout")
layout.FillDirection = Enum.FillDirection.Horizontal
layout.HorizontalAlignment = Enum.HorizontalAlignment.Center
layout.Padding = UDim.new(0, 8)
layout.Parent = hotbar

local slotButtons = {}
local function selectSlot(slot)
	selectedSlot = math.clamp(slot, 1, #Config.Gadgets)
	for i, btn in ipairs(slotButtons) do
		btn.BackgroundColor3 = if i == selectedSlot then Config.Colors.Gold else Config.Colors.Plum
		btn.TextColor3 = if i == selectedSlot then Config.Colors.Plum else Config.Colors.Cream
	end
end

for i, gadget in ipairs(Config.Gadgets) do
	local btn = Instance.new("TextButton")
	btn.Size = UDim2.new(0, 100, 0, 48)
	btn.Font = Enum.Font.GothamBold
	btn.TextSize = 12
	btn.TextWrapped = true
	btn.Text = tostring(i) .. ". " .. gadget.Name
	btn.MouseButton1Click:Connect(function()
		selectSlot(i)
	end)
	btn.Parent = hotbar
	table.insert(slotButtons, btn)
end
selectSlot(1)

local function makeActionBtn(text, xOffset, yOffset, callback)
	local btn = Instance.new("TextButton")
	btn.Size = UDim2.new(0, 108, 0, 44)
	btn.Position = UDim2.new(1, xOffset, 1, yOffset)
	btn.BackgroundColor3 = Config.Colors.Crimson
	btn.TextColor3 = Config.Colors.Cream
	btn.Font = Enum.Font.GothamBold
	btn.TextSize = 14
	btn.Text = text
	btn.MouseButton1Click:Connect(callback)
	btn.Parent = gui
	return btn
end

makeActionBtn("FIRE", -124, -130, function()
	local g = Config.Gadgets[selectedSlot]
	if g then
		fireRemote:FireServer(g.Id, mouse.Hit.Position)
	end
end)
makeActionBtn("DUNK (F)", -124, -80, function()
	dunkRemote:FireServer()
end)
makeActionBtn("WHY (E)", -240, -80, function()
	whyRemote:FireServer()
end)
makeActionBtn("VIP SHOP", -124, -180, function()
	purchaseRemote:FireServer("RingmasterVIP")
end)

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	local code = input.KeyCode
	if code == Enum.KeyCode.One then
		selectSlot(1)
	elseif code == Enum.KeyCode.Two then
		selectSlot(2)
	elseif code == Enum.KeyCode.Three then
		selectSlot(3)
	elseif code == Enum.KeyCode.Four then
		selectSlot(4)
	elseif code == Enum.KeyCode.Five then
		selectSlot(5)
	elseif code == Enum.KeyCode.F or code == Enum.KeyCode.ButtonX then
		dunkRemote:FireServer()
	elseif code == Enum.KeyCode.Q or code == Enum.KeyCode.ButtonY then
		charging = true
		chargeValue = 0
		meterBg.Visible = true
	elseif input.UserInputType == Enum.UserInputType.MouseButton1 or code == Enum.KeyCode.ButtonR2 then
		local g = Config.Gadgets[selectedSlot]
		if g then
			fireRemote:FireServer(g.Id, mouse.Hit.Position)
		end
	elseif code == Enum.KeyCode.ButtonL1 then
		selectSlot(selectedSlot - 1)
	elseif code == Enum.KeyCode.ButtonR1 then
		selectSlot(selectedSlot + 1)
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if charging and (input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.ButtonY) then
		charging = false
		meterBg.Visible = false
		shootRemote:FireServer(math.clamp(chargeValue, 0, 1))
	end
end)

RunService.RenderStepped:Connect(function(dt)
	if charging then
		chargeValue = math.min(1, chargeValue + dt * 1.15)
		meterFill.Size = UDim2.new(1, 0, chargeValue, 0)
	end
end)

matchStateRemote.OnClientEvent:Connect(function(st)
	local mins = math.floor(st.clock / 60)
	local secs = st.clock % 60
	local clockStr = string.format("%d:%02d", mins, secs)
	scoreBar.Text = string.format("YOU %d  |  Q%d %s  |  CLOWNS %d", st.home, st.quarter, clockStr, st.clowns)
end)

bannerRemote.OnClientEvent:Connect(function(title, sub)
	banner.Text = title .. (if sub and sub ~= "" then "\n" .. sub else "")
	task.delay(2.8, function()
		if banner.Text:sub(1, #title) == title then
			banner.Text = ""
		end
	end)
end)
