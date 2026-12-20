extends Node

signal connected
signal disconnected
signal socket_event(event_name: String, payload: Variant)
signal request_result(request_id: int, result: Variant)

var peer := WebSocketPeer.new()
var is_socket_connected := false
var next_request_id := 1
var pending_requests: Dictionary = {}

func connect_to_server(base_url: String) -> Error:
	var url := base_url.strip_edges()
	if url.begins_with("https://"):
		url = "wss://" + url.trim_prefix("https://")
	elif url.begins_with("http://"):
		url = "ws://" + url.trim_prefix("http://")
	if not url.begins_with("ws://") and not url.begins_with("wss://"):
		return ERR_INVALID_PARAMETER
	if url.ends_with("/"):
		url = url.trim_suffix("/")
	peer = WebSocketPeer.new()
	is_socket_connected = false
	return peer.connect_to_url(url + "/socket.io/?EIO=4&transport=websocket")

func _process(_delta: float) -> void:
	peer.poll()
	var state := peer.get_ready_state()
	if state == WebSocketPeer.STATE_OPEN:
		while peer.get_available_packet_count() > 0:
			var packet := peer.get_packet().get_string_from_utf8()
			_handle_packet(packet)
	elif state == WebSocketPeer.STATE_CLOSED and is_socket_connected:
		is_socket_connected = false
		disconnected.emit()

func _handle_packet(packet: String) -> void:
	if packet.begins_with("0"):
		peer.send_text("40")
		return
	if packet == "2":
		peer.send_text("3")
		return
	if packet.begins_with("40"):
		is_socket_connected = true
		connected.emit()
		return
	if packet.begins_with("43"):
		var split_at := packet.find("[")
		if split_at > 2:
			var request_id := int(packet.substr(2, split_at - 2))
			var parsed: Variant = JSON.parse_string(packet.substr(split_at))
			request_result.emit(request_id, parsed)
			pending_requests.erase(request_id)
		return
	if packet.begins_with("42"):
		var parsed: Variant = JSON.parse_string(packet.substr(2))
		if parsed is Array and parsed.size() >= 1:
			var event_name := str(parsed[0])
			var payload: Variant = parsed[1] if parsed.size() > 1 else null
			socket_event.emit(event_name, payload)

func emit_event(event_name: String, payload: Variant = null) -> void:
	if not is_socket_connected:
		return
	peer.send_text("42" + JSON.stringify([event_name, payload]))

func emit_with_ack(event_name: String, payload: Variant) -> int:
	if not is_socket_connected:
		return -1
	var request_id := next_request_id
	next_request_id += 1
	pending_requests[request_id] = true
	peer.send_text("42" + str(request_id) + JSON.stringify([event_name, payload]))
	return request_id

func close_connection() -> void:
	if peer.get_ready_state() != WebSocketPeer.STATE_CLOSED:
		peer.close()
	is_socket_connected = false
