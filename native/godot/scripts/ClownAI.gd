extends CharacterBody3D
# Stylized procedural clown AI reading HP, speed, damage, and token rewards from GameData.clowns.

signal defeated(clown_id: String, reward_tokens: int, pos: Vector3)

var clown_id: String = "grunt"
var hp: float = 62.0
var move_speed: float = 3.3
var reward_tokens: int = 8
var target: Node3D = null

func setup(type_id: String, spawn_pos: Vector3, player_node: Node3D) -> void:
	clown_id = type_id
	target = player_node
	global_position = spawn_pos
	var def := GameData.get_clown(type_id)
	hp = float(def.get("hp", 62.0))
	move_speed = float(def.get("speed", 3.3))
	reward_tokens = int(def.get("tok", 8))

	var col := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.42
	cap.height = float(def.get("h", 1.9))
	col.shape = cap
	col.position = Vector3(0, cap.height * 0.5, 0)
	add_child(col)

	var body := MeshInstance3D.new()
	var bm := CapsuleMesh.new()
	bm.radius = 0.38
	bm.height = cap.height * 0.72
	body.mesh = bm
	body.position = Vector3(0, cap.height * 0.42, 0)
	var bmat := StandardMaterial3D.new()
	bmat.albedo_color = Color(1.0, 0.18, 0.39) if type_id != "boss" else Color(0.75, 0.07, 0.12)
	body.material_override = bmat
	add_child(body)

	var nose := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = 0.11
	sm.height = 0.22
	nose.mesh = sm
	nose.position = Vector3(0, cap.height * 0.82, -0.34)
	var nmat := StandardMaterial3D.new()
	nmat.albedo_color = Color(1.0, 0.12, 0.24)
	nmat.emission_enabled = true
	nmat.emission = Color(1.0, 0.12, 0.24)
	nmat.emission_energy_multiplier = 2.0
	nose.material_override = nmat
	add_child(nose)

func _physics_process(delta: float) -> void:
	if target == null:
		return
	var dir := target.global_position - global_position
	dir.y = 0.0
	if dir.length() > 1.2:
		dir = dir.normalized()
		velocity.x = dir.x * move_speed
		velocity.z = dir.z * move_speed
		look_at(Vector3(target.global_position.x, global_position.y, target.global_position.z), Vector3.UP)
	else:
		velocity.x = 0.0
		velocity.z = 0.0
	if not is_on_floor():
		velocity.y -= 9.81 * delta
	move_and_slide()

func apply_damage(amount: float, _is_headshot: bool) -> void:
	hp -= amount
	if hp <= 0.0:
		emit_signal("defeated", clown_id, reward_tokens, global_position)
		queue_free()
