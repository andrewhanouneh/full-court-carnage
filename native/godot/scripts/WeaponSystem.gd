extends Node3D
# Reads canonical weapon tuning from GameData.weapons (pistol, smg, shotgun, rail, bazooka).

signal weapon_changed(weapon_name: String, ammo: int, mag: int)
signal fired(weapon_id: String, hit_pos: Vector3)

const LOADOUT := ["pistol", "smg", "shotgun", "rail", "bazooka"]
var current_index: int = 0
var ammo: Dictionary = {}
var cooldown: float = 0.0
var reload_timer: float = 0.0
@onready var haptics: Node = get_node_or_null("/root/Main/HapticsBridge")

func _ready() -> void:
	for id in LOADOUT:
		var def := GameData.get_weapon(id)
		ammo[id] = int(def.get("mag", 10))
	_emit_state()

func current_id() -> String:
	return LOADOUT[current_index]

func cycle(step: int) -> void:
	current_index = posmod(current_index + step, LOADOUT.size())
	reload_timer = 0.0
	if haptics:
		haptics.set_adaptive_trigger_profile(current_id())
	_emit_state()

func start_reload() -> void:
	var id := current_id()
	var def := GameData.get_weapon(id)
	if reload_timer > 0.0 or int(ammo.get(id, 0)) >= int(def.get("mag", 1)):
		return
	reload_timer = float(def.get("reload", 1.2))

func _process(delta: float) -> void:
	if cooldown > 0.0:
		cooldown -= delta
	if reload_timer > 0.0:
		reload_timer -= delta
		if reload_timer <= 0.0:
			var id := current_id()
			var def := GameData.get_weapon(id)
			ammo[id] = int(def.get("mag", 10))
			_emit_state()

func try_fire() -> void:
	if cooldown > 0.0 or reload_timer > 0.0:
		return
	var id := current_id()
	var def := GameData.get_weapon(id)
	var cur_ammo := int(ammo.get(id, 0))
	if cur_ammo <= 0:
		start_reload()
		return
	ammo[id] = cur_ammo - 1
	cooldown = 1.0 / maxf(0.1, float(def.get("rate", 1.0)))
	if haptics:
		haptics.pulse_weapon(id)

	var space := get_world_3d().direct_space_state
	var origin := global_position
	var dir := -global_transform.basis.z.normalized()
	var dmg := float(def.get("dmg", 25.0))
	var headshot_mult := float(GameData.court.get("headshotMultiplier", 2.1))
	var pellets := int(def.get("pellets", 1))
	var spread := float(def.get("spread", 0.01))
	var hit_point := origin + dir * 60.0

	for _i in range(pellets):
		var ray_dir := (dir + Vector3(randf_range(-spread, spread), randf_range(-spread, spread), 0)).normalized()
		var query := PhysicsRayQueryParameters3D.create(origin, origin + ray_dir * 90.0)
		var res := space.intersect_ray(query)
		if res.size() > 0:
			hit_point = res.position
			var collider = res.collider
			if collider and collider.has_method("apply_damage"):
				var is_head: bool = (res.position.y - collider.global_position.y) > 1.45
				collider.apply_damage(dmg * (headshot_mult if is_head else 1.0), is_head)
	emit_signal("fired", id, hit_point)
	_emit_state()

func _emit_state() -> void:
	var id := current_id()
	var def := GameData.get_weapon(id)
	emit_signal("weapon_changed", str(def.get("name", id)), int(ammo.get(id, 0)), int(def.get("mag", 10)))
