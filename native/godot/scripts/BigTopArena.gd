extends Node3D
# Procedural Big Top circus court built from canonical GameData.court metrics (meters, Y-up).

var spawn_points: Array[Vector3] = []
var trampolines: Array[Vector3] = []

func _ready() -> void:
	var c: Dictionary = GameData.court
	var width: float = float(c.get("width", 16.0))
	var length: float = float(c.get("length", 30.0))
	var rim_y: float = float(c.get("rimY", 3.05))
	var player_z: float = float(c.get("playerHoopZ", -13.2))
	var clown_z: float = float(c.get("clownHoopZ", 13.2))

	_add_static_box("OuterGround", Vector3(120, 0.4, 120), Vector3(0, -0.25, 0), Color(0.17, 0.03, 0.09), 0.85)
	_add_static_box("CourtFloor", Vector3(width, 0.1, length), Vector3(0, -0.05, 0), Color(0.72, 0.46, 0.23), 0.45)

	# Glowing court border lines
	_add_visual_box("HalfCourtLine", Vector3(width, 0.02, 0.14), Vector3(0, 0.01, 0), Color(1.0, 0.95, 0.82), true)
	_add_visual_box("SideLineL", Vector3(0.14, 0.02, length), Vector3(-width * 0.5, 0.01, 0), Color(1.0, 0.82, 0.25), true)
	_add_visual_box("SideLineR", Vector3(0.14, 0.02, length), Vector3(width * 0.5, 0.01, 0), Color(1.0, 0.82, 0.25), true)

	_build_hoop("PlayerHoop", player_z, -1.0, rim_y, Color(0.18, 0.90, 0.84))
	_build_hoop("ClownHoop", clown_z, 1.0, rim_y, Color(1.0, 0.18, 0.39))

	# Striped circus tent perimeter ring
	var panels := 24
	var radius := 23.0
	for i in range(panels):
		var ang := (float(i) / float(panels)) * TAU
		var x := sin(ang) * radius
		var z := cos(ang) * radius
		var col := Color(0.89, 0.07, 0.23) if i % 2 == 0 else Color(1.0, 0.95, 0.82)
		var mesh := _add_visual_box("TentPanel_" + str(i), Vector3(6.2, 11.0, 0.25), Vector3(x, 5.5, z), col, false)
		mesh.rotation.y = ang

	# Corner trampolines matching web src/arcade.js layout
	trampolines = [
		Vector3(-6.6, 0.1, -8.6),
		Vector3(6.6, 0.1, -8.6),
		Vector3(-6.6, 0.1, 4.0),
		Vector3(6.6, 0.1, 4.0),
	]
	for i in range(trampolines.size()):
		_add_visual_box("Trampoline_" + str(i), Vector3(1.8, 0.22, 1.8), trampolines[i], Color(0.18, 0.90, 0.84), true)

	# Clown perimeter spawn points
	for i in range(8):
		var ang := (float(i) / 8.0) * TAU
		spawn_points.append(Vector3(sin(ang) * 10.5, 0.2, cos(ang) * 14.5))

func _build_hoop(label: String, z_pos: float, side_sign: float, rim_y: float, accent: Color) -> void:
	_add_static_box(label + "_Pole", Vector3(0.32, rim_y + 1.0, 0.32), Vector3(0, (rim_y + 1.0) * 0.5, z_pos + side_sign * 2.1), Color(0.24, 0.27, 0.35), 0.35)
	_add_visual_box(label + "_Backboard", Vector3(1.8, 1.1, 0.1), Vector3(0, rim_y + 0.45, z_pos + side_sign * 0.55), Color(0.94, 0.97, 1.0), false)
	var rim := MeshInstance3D.new()
	rim.name = label + "_Rim"
	var torus := TorusMesh.new()
	torus.inner_radius = 0.27
	torus.outer_radius = 0.34
	rim.mesh = torus
	var mat := StandardMaterial3D.new()
	mat.albedo_color = accent
	mat.emission_enabled = true
	mat.emission = accent
	mat.emission_energy_multiplier = 2.0
	rim.material_override = mat
	rim.position = Vector3(0, rim_y, z_pos)
	add_child(rim)

func _add_static_box(label: String, size: Vector3, pos: Vector3, col: Color, roughness: float) -> void:
	var body := StaticBody3D.new()
	body.name = label
	body.position = pos
	var col_shape := CollisionShape3D.new()
	var box_shape := BoxShape3D.new()
	box_shape.size = size
	col_shape.shape = box_shape
	body.add_child(col_shape)
	var mesh := _make_mesh(size, col, roughness, false)
	body.add_child(mesh)
	add_child(body)

func _add_visual_box(label: String, size: Vector3, pos: Vector3, col: Color, emissive: bool) -> MeshInstance3D:
	var mesh := _make_mesh(size, col, 0.55, emissive)
	mesh.name = label
	mesh.position = pos
	add_child(mesh)
	return mesh

func _make_mesh(size: Vector3, col: Color, roughness: float, emissive: bool) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	var mat := StandardMaterial3D.new()
	mat.albedo_color = col
	mat.roughness = roughness
	if emissive:
		mat.emission_enabled = true
		mat.emission = col
		mat.emission_energy_multiplier = 1.6
	mi.material_override = mat
	return mi
