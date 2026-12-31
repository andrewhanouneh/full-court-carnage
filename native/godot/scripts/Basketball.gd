extends RigidBody3D
# Arc basketball physics, bounce restitution, rim scoring trigger, and 2pt/3pt/deep 4pt scoring.

signal basket_scored(points: int, label: String)

const BALL_RADIUS := 0.14
var is_held: bool = false
var shot_cooldown: float = 0.0
var launch_origin: Vector3 = Vector3.ZERO
var player_hoop_pos: Vector3 = Vector3(0, 3.05, -13.2)

func _ready() -> void:
	var c: Dictionary = GameData.court
	player_hoop_pos = Vector3(0, float(c.get("rimY", 3.05)), float(c.get("playerHoopZ", -13.2)))

	var col := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = BALL_RADIUS
	col.shape = sphere
	add_child(col)

	var mi := MeshInstance3D.new()
	var sm := SphereMesh.new()
	sm.radius = BALL_RADIUS
	sm.height = BALL_RADIUS * 2.0
	mi.mesh = sm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.95, 0.44, 0.12)
	mat.roughness = 0.55
	mi.material_override = mat
	add_child(mi)

	var pm := PhysicsMaterial.new()
	pm.bounce = 0.78
	pm.friction = 0.6
	physics_material_override = pm

func launch_shot(from_pos: Vector3, accuracy: float, green_window: float = 0.09) -> void:
	is_held = false
	freeze = false
	global_position = from_pos
	launch_origin = from_pos
	var err := absf(accuracy - 0.8)
	var target := player_hoop_pos
	if err > green_window:
		target += Vector3(randf_range(-0.6, 0.6), 0, randf_range(-0.5, 0.5))
	var dist := from_pos.distance_to(target)
	var flight := clampf(0.72 + dist * 0.05, 0.75, 1.85)
	var g := float(GameData.court.get("gravity", 9.81))
	var d := target - from_pos
	linear_velocity = Vector3(d.x / flight, (d.y + 0.5 * g * flight * flight) / flight, d.z / flight)
	shot_cooldown = 0.35

func _physics_process(delta: float) -> void:
	if shot_cooldown > 0.0:
		shot_cooldown -= delta
	if is_held or shot_cooldown > 0.0:
		return
	var horiz := Vector2(global_position.x - player_hoop_pos.x, global_position.z - player_hoop_pos.z).length()
	var dy := global_position.y - player_hoop_pos.y
	if horiz < 0.42 and dy < 0.25 and dy > -0.45 and linear_velocity.y < 0.0:
		shot_cooldown = 1.2
		var shot_dist := Vector2(launch_origin.x, launch_origin.z + 13.2).length()
		var pts := 4 if shot_dist > 14.0 else (3 if shot_dist > 6.75 else 2)
		var label := "FROM ANOTHER ZIP CODE" if pts == 4 else ("THREE POINTER" if pts == 3 else "BUCKET")
		emit_signal("basket_scored", pts, label)
