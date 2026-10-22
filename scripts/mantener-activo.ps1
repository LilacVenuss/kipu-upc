# Inicia sesión en Kipu (Supabase) una vez por semana para que el proyecto gratuito no se pause por inactividad.
# Lo ejecuta la tarea "Kipu - mantener Supabase activo" del Programador de tareas (miércoles 8 p. m.).
# Usa la cuenta de prueba del admin del sistema (scripts/seed.ts). Registro: %LOCALAPPDATA%\kipu\mantener-activo.log

$registro = Join-Path $env:LOCALAPPDATA 'kipu\mantener-activo.log'
New-Item -ItemType Directory -Force (Split-Path $registro) | Out-Null
$hora = Get-Date -Format 'yyyy-MM-dd HH:mm'

try {
  $r = Invoke-RestMethod 'https://fhiikgzkbvecmixbcbnd.supabase.co/functions/v1/login-dni' -Method Post -TimeoutSec 60 `
    -Headers @{ apikey = 'sb_publishable_YcBZewkmTxwKqumvg0mLqQ_yeMwv9FB' } -ContentType 'application/json' `
    -Body '{"usuario":"10203040","password":"kipu123"}'
  Add-Content $registro "$hora  OK: sesión iniciada como $($r.sesion.nombre) ($($r.sesion.rol))"
} catch {
  # Si el proyecto ya estaba pausado, hay que restaurarlo desde el panel de Supabase (Restore project)
  Add-Content $registro "$hora  ERROR: $($_.Exception.Message)"
}
