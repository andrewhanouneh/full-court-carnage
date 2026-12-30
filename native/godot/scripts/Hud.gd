extends CanvasLayer
# Console-safe HUD honoring TV overscan margins (48px safe border).

var score_label: Label
var weapon_label: Label
var banner_label: Label
var meter_bg: ColorRect
var meter_fill: ColorRect
var banner_timer: float = 0.0

func _ready() -> void:
	score_label = Label.new()
	score_label.position = Vector2(48, 32)
	score_label.add_theme_font_size_override("font_size", 28)
	score_label.modulate = Color(1.0, 0.82, 0.25)
	add_child(score_label)

	weapon_label = Label.new()
	weapon_label.position = Vector2(48, 996)
	weapon_label.add_theme_font_size_override("font_size", 26)
	weapon_label.modulate = Color(0.18, 0.90, 0.84)
	add_child(weapon_label)

	banner_label = Label.new()
	banner_label.position = Vector2(660, 180)
	banner_label.add_theme_font_size_override("font_size", 36)
	banner_label.modulate = Color(1.0, 0.95, 0.82)
	add_child(banner_label)

	meter_bg = ColorRect.new()
	meter_bg.size = Vector2(24, 180)
	meter_bg.position = Vector2(1040, 450)
	meter_bg.color = Color(0.08, 0.04, 0.15, 0.85)
	meter_bg.visible = false
	add_child(meter_bg)

	meter_fill = ColorRect.new()
	meter_fill.size = Vector2(24, 0)
	meter_fill.position = Vector2(0, 180)
	meter_fill.color = Color(0.24, 1.0, 0.43)
	meter_bg.add_child(meter_fill)

func _process(delta: float) -> void:
	if banner_timer > 0.0:
		banner_timer -= delta
		if banner_timer <= 0.0:
			banner_label.text = ""

func update_score(home: int, clowns: int, quarter: int, clock: float, tokens: int) -> void:
	var mins := int(clock) / 60
	var secs := int(clock) % 60
	score_label.text = "YOU %d  |  Q%d %d:%02d  |  CLOWNS %d  |  TOKENS %d" % [home, quarter, mins, secs, clowns, tokens]

func set_weapon(weapon_name: String, ammo: int, mag: int) -> void:
	weapon_label.text = "%s   %d / %d" % [weapon_name, ammo, mag]

func flash_banner(text: String) -> void:
	banner_label.text = text
	banner_timer = 2.4

func set_shot_meter(active: bool, value: float) -> void:
	meter_bg.visible = active
	var h := clampf(value, 0.0, 1.0) * 180.0
	meter_fill.position = Vector2(0, 180.0 - h)
	meter_fill.size = Vector2(24.0, h)
