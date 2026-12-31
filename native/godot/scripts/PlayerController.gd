extends CharacterBody3D
# Console-ready FPS controller with DualSense/Xbox right-stick look, double jump, slide,
# basketball pickup/charge shot meter, and close-range dunk.

signal shot_meter_changed(active: bool, value: float)
signal dunk_scored()

const BASE_SPEED := 5.6
const SPRINT_SPEED := 8.2
const JUMP_VEL := 8.3
const LOOK_SENS := 0.0022
const STICK_SENS := 2.9

@onready var cam: Camera3D = $Camera3D
@onready var weapons: Node3D = $Camera3D/WeaponSystem
@onready var ball: RigidBody3D = get_node_or_null("/root/Main/Basketball")
@onready var haptics: Node = get_node_or_null("/root/Main/HapticsBridge")

var yaw: float = 0.0
var pitch: float = 0.0
var jumps_used: int = 0
var holding_ball: bool = false
var charging_shot: bool = false
var charge_val: float = 0.0
var slide_timer: float = 0.0

func _ready() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		yaw -= event.relative.x * LOOK_SENS
		pitch = clampf(pitch - event.relative.y * LOOK_SENS, -1.48, 1.48)
	elif event.is_action_pressed("weapon_next"):
		weapons.cycle(1)
	elif event.is_action_pressed("weapon_prev"):
		weapons.cycle(-1)
	elif event.is_action_pressed("reload") and not holding_ball:
		weapons.start_reload()
	elif event.is_action_pressed("use_ball"):
		_toggle_ball()
	elif event.is_action_pressed("dunk") and holding_ball:
		_try_dunk()
	elif event.is_action_pressed("pause"):
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if Input.mouse_mode == Input.MOUSE_MODE_CAPTURED else Input.MOUSE_MODE_CAPTURED

func _physics_process(delta: float) -> void:
	# Right-stick look for DualSense & Xbox controllers
	var rx := Input.get_joy_axis(0, JOY_AXIS_RIGHT_X)
	var ry := Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)
	if absf(rx) > 0.14:
		yaw -= rx * STICK_SENS * delta
	if absf(ry) > 0.14:
		pitch = clampf(pitch - ry * STICK_SENS * delta, -1.48, 1.48)

	rotation.y = yaw
	cam.rotation.x = pitch

	var input_vec := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var dir := (transform.basis * Vector3(input_vec.x, 0, input_vec.y)).normalized()
	var speed := SPRINT_SPEED if Input.is_action_pressed("sprint") else BASE_SPEED

	if Input.is_action_just_pressed("slide") and is_on_floor() and dir.length() > 0.1:
		slide_timer = 0.65
		velocity.x = dir.x * 12.2
		velocity.z = dir.z * 12.2
	elif slide_timer > 0.0:
		slide_timer -= delta
		velocity.x *= exp(-1.6 * delta)
		velocity.z *= exp(-1.6 * delta)
	else:
		velocity.x = move_toward(velocity.x, dir.x * speed, 28.0 * delta)
		velocity.z = move_toward(velocity.z, dir.z * speed, 28.0 * delta)

	if is_on_floor():
		jumps_used = 0
	if Input.is_action_just_pressed("jump") and (is_on_floor() or jumps_used < 2):
		velocity.y = JUMP_VEL
		jumps_used += 1

	velocity.y -= 19.0 * delta
	move_and_slide()

	# Keep inside walkable court area
	var max_x := float(GameData.court.get("walkableX", 11.0)) - 0.4
	var max_z := float(GameData.court.get("walkableZ", 18.0)) - 0.4
	global_position.x = clampf(global_position.x, -max_x, max_x)
	global_position.z = clampf(global_position.z, -max_z, max_z)

	# Handle ball hold / shot meter / weapon fire
	if holding_ball and ball != null:
		ball.global_position = cam.global_position + (-cam.global_transform.basis.z * 0.65) + Vector3(0, -0.25, 0)
		if Input.is_action_pressed("fire"):
			charging_shot = true
			charge_val = minf(1.1, charge_val + delta * 1.12)
			emit_signal("shot_meter_changed", true, charge_val)
		elif charging_shot:
			charging_shot = false
			holding_ball = false
			emit_signal("shot_meter_changed", false, 0.0)
			ball.launch_shot(cam.global_position, charge_val)
			charge_val = 0.0
	elif Input.is_action_pressed("fire"):
		weapons.try_fire()

func _toggle_ball() -> void:
	if ball == null:
		return
	if holding_ball:
		holding_ball = false
		ball.is_held = false
		ball.freeze = false
		ball.linear_velocity = -cam.global_transform.basis.z * 4.5 + Vector3(0, 2.0, 0)
	elif global_position.distance_to(ball.global_position) < 3.6:
		holding_ball = true
		ball.is_held = true
		ball.freeze = true

func _try_dunk() -> void:
	if ball == null:
		return
	var rim := Vector3(0, float(GameData.court.get("rimY", 3.05)), float(GameData.court.get("playerHoopZ", -13.2)))
	if global_position.distance_to(rim) < 4.5:
		holding_ball = false
		ball.is_held = false
		ball.freeze = false
		ball.global_position = rim + Vector3(0, -0.2, 0)
		ball.linear_velocity = Vector3(0, -6.0, 0.5)
		if haptics:
			haptics.pulse_dunk()
		emit_signal("dunk_scored")
