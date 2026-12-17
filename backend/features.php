<?php
date_default_timezone_set('Asia/Kolkata');
$today = date('Y-m-d');
function rows($db, $sql, $p = []) { $s = $db->prepare($sql); $s->execute($p); return $s->fetchAll(PDO::FETCH_ASSOC); }
$body = fn() => json_decode(file_get_contents('php://input'), true) ?? [];
$locked = fn($l) => $l['status'] === 'sealed' && $l['unlock_date'] > $today;

if (preg_match('#^/api/attachments/(\d+)$#', $path, $x) && $m === 'GET') {
  $a = rows($db, 'SELECT a.*,l.status,l.unlock_date FROM future_letter_attachments a JOIN future_letters l ON l.id=a.letter_id WHERE a.id=?', [$x[1]])[0] ?? null;
  if (!$a || $locked($a)) out(['error'=>'Locked'], 403);
  header('Content-Type: application/octet-stream');
  header('Content-Disposition: attachment; filename="'.preg_replace('/[^\w. -]/', '_', $a['file_name']).'"');
  readfile(__DIR__.'/private/'.$a['stored_name']); exit;
}
if (preg_match('#^/api/letters(?:/(\d+)(/files)?)?$#', $path, $x)) {
  $id = $x[1] ?? null;
  $old = $id ? (rows($db, 'SELECT * FROM future_letters WHERE id=?', [$id])[0] ?? out(['error'=>'Not found'], 404)) : null;
  if ($m === 'GET') {
    $db->prepare("UPDATE future_letters SET opened_at=now() WHERE status='sealed' AND unlock_date<=? AND opened_at IS NULL")->execute([$today]);
    $all = rows($db, 'SELECT * FROM future_letters ORDER BY unlock_date');
    foreach ($all as &$l) {
      $l['locked'] = $locked($l);
      $l['files'] = $l['locked'] ? [] : rows($db, 'SELECT id,file_name FROM future_letter_attachments WHERE letter_id=?', [$l['id']]);
      if ($l['locked']) unset($l['content']);
    }
    out($all);
  }
  if ($m === 'DELETE' && $id) {
    foreach (rows($db, 'SELECT stored_name FROM future_letter_attachments WHERE letter_id=?', [$id]) as $a) @unlink(__DIR__.'/private/'.$a['stored_name']);
    rows($db, 'DELETE FROM future_letters WHERE id=?', [$id]); out(['ok'=>true]);
  }
  if ($old && $old['status'] === 'sealed') out(['error'=>'A sealed letter cannot be changed.'], 403);
  if (!empty($x[2])) {
    $f = $_FILES['file'] ?? null;
    if (!$f || $f['error']) out(['error'=>'Upload failed. Keep files under 2 MB.'], 400);
    if (!is_dir(__DIR__.'/private')) mkdir(__DIR__.'/private');
    $n = bin2hex(random_bytes(12)); move_uploaded_file($f['tmp_name'], __DIR__."/private/$n");
    rows($db, 'INSERT INTO future_letter_attachments(letter_id,file_name,stored_name) VALUES(?,?,?)', [$id, basename($f['name']), $n]); out(['ok'=>true]);
  }
  $b = $body();
  if (empty($b['title']) || empty($b['unlock_date'])) out(['error'=>'Add a title and unlock date.'], 422);
  $status = ($b['status'] ?? '') === 'sealed' ? 'sealed' : 'draft';
  if ($status === 'sealed' && $b['unlock_date'] <= $today) out(['error'=>'To seal a letter, choose a future date.'], 422);
  $v = [$b['title'], $b['content'] ?? '', $b['category'] ?? null, $b['unlock_date'], $status];
  if ($id) rows($db, 'UPDATE future_letters SET title=?,content=?,category=?,unlock_date=?,status=?,updated_at=now() WHERE id=?', [...$v, $id]);
  else rows($db, 'INSERT INTO future_letters(title,content,category,unlock_date,status) VALUES(?,?,?,?,?)', $v);
  out(['ok'=>true]);
}
$tables = [
  'checkins'=>['daily_checkins', ['checkin_date','mood','highlights','learning','gratitude','improvement','tomorrow_priority','photo_path']],
  'people'=>['important_people', ['name','photo_path','relationship','birthday','description','personal_notes']],
  'dates'=>['people_special_dates', ['person_id','title','event_date','notes']],
  'links'=>['people_memories', ['person_id','memory_id','notes']],
  'vision'=>['vision_cards', ['title','description','motivation','category','status','pinned','position','photo_path','entry_id']],
];
if (preg_match('#^/api/(checkins|people|dates|links|vision)(?:/(\d+))?$#', $path, $x)) {
  [$t, $cols] = $tables[$x[1]]; $id = $x[2] ?? null;
  if ($m === 'GET') out(rows($db, "SELECT * FROM $t ORDER BY id DESC"));
  try {
    if ($m === 'DELETE' && $id) { rows($db, "DELETE FROM $t WHERE id=?", [$id]); out(['ok'=>true]); }
    $b = $body();
    $use = array_values(array_filter($cols, fn($c) => array_key_exists($c, $b)));
    if (!$use) out(['error'=>'Nothing to save.'], 422);
    $v = array_map(fn($c) => is_bool($b[$c]) ? ($b[$c] ? 't' : 'f') : ($b[$c] === '' ? null : $b[$c]), $use);
    if ($id) rows($db, "UPDATE $t SET ".implode(',', array_map(fn($c) => "$c=?", $use))." WHERE id=?", [...$v, $id]);
    else rows($db, "INSERT INTO $t(".implode(',', $use).") VALUES(".implode(',', array_fill(0, count($use), '?')).")", $v);
    out(['ok'=>true]);
  } catch (PDOException $e) {
    out(['error'=>$e->getCode() === '23505' ? 'That day already has a check-in. Edit it instead.' : 'Please check the required fields.'], 422);
  }
}
