extends Node
# Unified console haptics & DualSense / Xbox rumble abstraction.
# Uses standard Godot joypad vibration on PC/Xbox/Steam Deck, and documents
# W4 Games Console SDK native calls for PS5 DualSense adaptive triggers & controller speaker.

func pulse_weapon(weapon_id: String, device_id: int = 0) -> void:
	match weapon_id:
		"pistol":
			Input.start_joy_vibration(device_id, 0.25, 0.45, 0.08)
		"smg":
			Input.start_joy_vibration(device_id, 0.15, 0.3, 0.05)
		"shotgun", "bazooka":
			Input.start_joy_vibration(device_id, 0.9, 0.65, 0.22)
		"rail":
			Input.start_joy_vibration(device_id, 1.0, 0.85, 0.28)
		_:
			Input.start_joy_vibration(device_id, 0.3, 0.35, 0.1)

func pulse_dunk(device_id: int = 0) -> void:
	Input.start_joy_vibration(device_id, 1.0, 1.0, 0.35)

func pulse_rim_clank(device_id: int = 0) -> void:
	Input.start_joy_vibration(device_id, 0.4, 0.15, 0.12)

func pulse_hurt(device_id: int = 0) -> void:
	Input.start_joy_vibration(device_id, 0.75, 0.35, 0.2)

func set_adaptive_trigger_profile(weapon_id: String) -> void:
	# Native PS5 hook (enabled when built with W4 Games Console SDK / Sony DualSense GDExtension):
	# - "pistol" / "rail": Weapon-mode click resistance on R2 (start=2, end=6, strength=6)
	# - "shotgun": Heavy break resistance on R2 (start=1, end=5, strength=8)
	# - "ball_charge": Smooth progressive feedback on R2 tied to shot meter green window
	# - "smg": Vibration mode pulse on R2 (position=1, amplitude=5, frequency=24)
	var _profile := weapon_id

func play_controller_speaker_sfx(sfx_name: String) -> void:
	# Native PS5 hook: routes "honk", "swish", "whistle", and "buzzer" to DualSense speaker.
	var _sfx := sfx_name
