extends Node3D
# Match loop orchestrator: 4-quarter clock, scoreboard, clown wave spawning, and signals to HUD.

const ClownAIScript := preload("res://scripts/ClownAI.gd")

@onready var arena: Node3D = $BigTopArena
@onready var player: CharacterBody3D = $Player
@onready var ball: RigidBody3D = $Basketball
@onready var clowns_root: Node3D = $ClownsRoot
@onready var hud: CanvasLayer = $Hud
@onready var weapons: Node3D = $Player/Camera3D/WeaponSystem

var home_score: int = 0
var clown_score: int = 0
var quarter: int = 1
var clock: float = 90.0
var tokens: int = 0
var spawn_timer: float = 1.5

func _ready() -> void:
	ball.basket_scored.connect(_on_basket_scored)
	player.dunk_scored.connect(_on_dunk_scored)
	player.shot_meter_changed.connect(hud.set_shot_meter)
	weapons.weapon_changed.connect(hud.set_weapon)
	hud.update_score(home_score, clown_score, quarter, clock, tokens)

func _process(delta: float) -> void:
	clock -= delta
	if clock <= 0.0:
		quarter = 1 if quarter >= 4 else quarter + 1
		clock = float(GameData.court.get("quarterSeconds", 90))
	spawn_timer -= delta
	if spawn_timer <= 0.0 and clowns_root.get_child_count() < 8:
		spawn_timer = 2.6
		_spawn_clown()
	hud.update_score(home_score, clown_score, quarter, maxf(0.0, clock), tokens)

func _spawn_clown() -> void:
	var pool := ["grunt", "wheelie", "juggler", "stilts"]
	var pick_id: String = pool[randi() % pool.size()]
	var pos := Vector3(randf_range(-8.0, 8.0), 0.2, randf_range(-12.0, -4.0))
	if arena.spawn_points.size() > 0:
		pos = arena.spawn_points[randi() % arena.spawn_points.size()]
	var clown := CharacterBody3D.new()
	clown.set_script(ClownAIScript)
	clowns_root.add_child(clown)
	clown.setup(pick_id, pos, player)
	clown.defeated.connect(_on_clown_defeated)

func _on_basket_scored(pts: int, label: String) -> void:
	home_score += pts
	tokens += pts * 12
	hud.flash_banner(label + " +" + str(pts))

func _on_dunk_scored() -> void:
	home_score += 2
	tokens += 30
	hud.flash_banner("SLAM DUNK +2")

func _on_clown_defeated(_id: String, reward: int, _pos: Vector3) -> void:
	tokens += reward
	hud.flash_banner("CLOWN POPPED +" + str(reward) + " TOKENS")
