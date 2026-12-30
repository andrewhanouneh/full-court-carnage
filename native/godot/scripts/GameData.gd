extends Node
# Autoload singleton loading canonical game tuning from res://data/game_data.json
# Exported directly from src/ via `npm run export:native`.

var data: Dictionary = {}
var court: Dictionary = {}
var weapons: Array = []
var clowns: Array = []
var arenas: Array = []
var trophies: Array = []

func _ready() -> void:
	load_game_data()

func load_game_data() -> void:
	var path := "res://data/game_data.json"
	if not FileAccess.file_exists(path):
		push_warning("GameData: missing " + path)
		return
	var file := FileAccess.open(path, FileAccess.READ)
	if file == null:
		return
	var parsed = JSON.parse_string(file.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		data = parsed
		court = parsed.get("court", {})
		weapons = parsed.get("weapons", [])
		clowns = parsed.get("clowns", [])
		arenas = parsed.get("arenas", [])
		trophies = parsed.get("trophies", [])

func get_weapon(weapon_id: String) -> Dictionary:
	for w in weapons:
		if str(w.get("id", "")) == weapon_id:
			return w
	return {}

func get_clown(clown_id: String) -> Dictionary:
	for c in clowns:
		if str(c.get("id", "")) == clown_id:
			return c
	return {}
