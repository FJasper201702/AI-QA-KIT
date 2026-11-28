# Fills the BAU Quality Report template with a collected dataset (Excel COM; keeps charts, formats and conditional formatting).
#   powershell -File qr-build.ps1 -Dataset data\2026Q3\dataset.json -Template template\BAU_Quality Report Template.xlsx -Out output\QualityReport_Project_Q3-2026.xlsx -ModifiedBy "Name"
param(
  [Parameter(Mandatory)][string]$Dataset,
  [Parameter(Mandatory)][string]$Template,
  [Parameter(Mandatory)][string]$Out,
  [string]$ModifiedBy = 'QA Bot',
  [string]$Config = ''
)
$ErrorActionPreference = 'Stop'
$ds = Get-Content $Dataset -Raw -Encoding UTF8 | ConvertFrom-Json
$cfgPath = if ($Config) { $Config } else { Join-Path $PSScriptRoot 'config.json' }
$cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
Copy-Item $Template $Out -Force
$Out = (Resolve-Path $Out).Path
$today = Get-Date
$stamp = $today.ToString('yyyy/MM/dd')

function Arr2D($rows, $cols) { , (New-Object 'object[,]' $rows, $cols) }
function N($v) { ([double]$v).ToString('R', [Globalization.CultureInfo]::InvariantCulture) }
function Txt($s) { $s = [string]$s; if ($s -match '^[=+\-@]') { "'" + $s } else { $s } }
function Set-Block($range, $arr) {
  try { [void]$range.GetType().InvokeMember('Value2', [Reflection.BindingFlags]::SetProperty, $null, $range, @(, $arr)) }
  catch {
    $r0 = $arr.GetLength(0); $c0 = $arr.GetLength(1)
    for ($i = 0; $i -lt $r0; $i++) { for ($j = 0; $j -lt $c0; $j++) { try { $range.Cells.Item($i + 1, $j + 1).Value2 = $arr[$i, $j] } catch { throw ("cell " + $range.Cells.Item($i + 1, $j + 1).Address() + " value=[" + $arr[$i, $j] + "] " + $_.Exception.Message) } } }
  }
}
function Fit-Height($ws, $addr, $text, $minH) {
  $c = $ws.Range($addr).MergeArea
  $w = [double]$c.Width; $fs = [double]$ws.Range($addr).Font.Size
  if ($fs -le 0) { $fs = 10 }
  $perLine = [Math]::Max(8, [Math]::Floor($w / ($fs * 0.52)))
  $lines = 0
  foreach ($p in ($text -split "`n")) { $lines += [Math]::Max(1, [Math]::Ceiling($p.Length / $perLine)) }
  [Math]::Max($minH, $lines * $fs * 1.3 + 6)
}
function Set-Rows-Height($ws, $row, $texts) {
  $h = 0
  foreach ($k in $texts.Keys) { $h = [Math]::Max($h, (Fit-Height $ws ($k + $row) $texts[$k] 20)) }
  $ws.Rows($row).RowHeight = [Math]::Min(409, $h)
}

$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false; $xl.DisplayAlerts = $false
try {
  $wb = $xl.Workbooks.Open($Out)
  $sum = $wb.Worksheets.Item('Recurring_Bug_RawData')
  $qr = $wb.Worksheets.Item('Quality Report')
  $bt = $wb.Worksheets.Item('Bug Transition Table')

  # ---------- Raw Data sheet (copy of the template raw sheet, summary tables removed) ----------
  $sum.Copy([Type]::Missing, $sum)
  $raw = $wb.Worksheets.Item($sum.Index + 1)
  $raw.Name = 'Raw Data'
  $rows = @($ds.recurring)
  $n = $rows.Count
  $raw.Range('A8:XFD2000').UnMerge() | Out-Null
  $raw.Range('A8:XFD2000').Clear() | Out-Null
  $raw.Range('A2:R7').ClearContents() | Out-Null
  $heads = 'Bug ID','Reporter','Assigned To','Priority','Severity','Category','Date Submitted','OS Version','Browser Version','Platform','Summary','Status','Fixed in Version','Module','QA','Root Cause','Reopened after Fixed Confirmed','Root Cause Basis (auto)','QA Comment (Fix Inadequate)'
  for ($i = 0; $i -lt $heads.Count; $i++) { $raw.Cells.Item(1, $i + 1).Value2 = $heads[$i] }
  $raw.Range('A1:P1').Copy() | Out-Null
  $raw.Range('Q1:S1').PasteSpecial(-4122) | Out-Null
  $raw.Range('A2:P2').Copy() | Out-Null
  if ($n -gt 0) { $raw.Range("A2:P$($n + 1)").PasteSpecial(-4122) | Out-Null }
  if ($n -gt 0) {
    $a = New-Object 'object[,]' $n, 19
    for ($i = 0; $i -lt $n; $i++) {
      $r = $rows[$i]
      $a[$i,0] = [string]$r.id; $a[$i,1] = [string]$r.source; $a[$i,2] = [string]$r.assignedTo; $a[$i,3] = [string]$r.priority; $a[$i,4] = [string]$r.severity
      $a[$i,5] = [string]$r.category
      $a[$i,6] = [string]$r.fiDate; $a[$i,9] = 'Web'; $a[$i,10] = Txt $r.title; $a[$i,11] = [string]$r.status
      $a[$i,12] = [string]$r.fixedInVersion; $a[$i,13] = [string]$r.module; $a[$i,14] = [string]$r.qa; $a[$i,15] = [string]$r.rootCause
      $a[$i,16] = $(if ($r.trueReopen) { 'Yes' } else { 'No' }); $a[$i,17] = [string]$r.rootCauseBasis; $a[$i,18] = Txt $r.qaComment
    }
    Set-Block $raw.Range("A2:S$($n + 1)") $a
    $raw.Range("G2:G$($n + 1)").NumberFormat = 'yyyy-mm-dd'
  }
  $raw.Range('A1:S1').Font.Bold = $true
  $raw.Columns('Q:S').ColumnWidth = 22
  $raw.Columns('K').ColumnWidth = 60
  $raw.Range("A1:S$($n + 1)").AutoFilter() | Out-Null
  $RAWN = 5000
  $sum.Range('A1:R8').ClearContents() | Out-Null

  # ---------- Summary tables ----------
  $catAll = @(); foreach ($r in 11..33) { $catAll += [string]$sum.Cells.Item($r, 3).Value2 }
  $rcAll = @(); foreach ($r in 39..50) { $rcAll += [string]$sum.Cells.Item($r, 3).Value2 }
  function Cnt($field, $v) { @($rows | Where-Object { $_.$field -eq $v }).Count }
  function Sort-Names($names, $field) { @($names | Sort-Object @{e = { -(Cnt $field $_) } }, @{e = { [array]::IndexOf($names, $_) } }) }
  $cats = Sort-Names $catAll 'category'
  $unk = @($rows | Where-Object { $catAll -notcontains $_.category } | ForEach-Object { $_.category } | Sort-Object -Unique)
  if ($unk.Count) { Write-Warning ("Categories not in template list (counted nowhere): " + ($unk -join ', ')) }
  $rcs = Sort-Names $rcAll 'rootCause'
  foreach ($i in 0..22) { $r = 11 + $i; $sum.Cells.Item($r, 3).Value2 = $cats[$i]; $sum.Cells.Item($r, 7).Formula = "=COUNTIF('Raw Data'!`$F`$2:`$F`$$RAWN,C$r)" }
  foreach ($i in 0..11) { $r = 39 + $i; $sum.Cells.Item($r, 3).Value2 = $rcs[$i]; $sum.Cells.Item($r, 7).Formula = "=COUNTIF('Raw Data'!`$P`$2:`$P`$$RAWN,C$r)" }

  # QA table (insert rows first: bottom-up)
  $qaNames = @($ds.byQA | ForEach-Object { $_[0] })
  $sevNames = @($ds.bySeverity | ForEach-Object { $_[0] })
  $qaExtra = [Math]::Max(0, $qaNames.Count - 3)
  for ($i = 0; $i -lt $qaExtra; $i++) { $sum.Rows(66).Insert() | Out-Null; $sum.Range('A65:R65').Copy() | Out-Null; $sum.Range('A66:R66').PasteSpecial(-4122) | Out-Null }
  $sevExtra = [Math]::Max(0, $sevNames.Count - 2)
  for ($i = 0; $i -lt $sevExtra; $i++) { $sum.Rows(58).Insert() | Out-Null; $sum.Range('A57:R57').Copy() | Out-Null; $sum.Range('A58:R58').PasteSpecial(-4122) | Out-Null }
  $sevFirst = 56; $sevLast = 55 + [Math]::Max(2, $sevNames.Count); $sevTot = $sevLast + 1
  $qaFirst = 63 + $sevExtra; $qaLast = $qaFirst + [Math]::Max(3, $qaNames.Count) - 1; $qaTot = $qaLast + 1
  for ($i = 0; $i -lt $sevNames.Count; $i++) { $r = $sevFirst + $i; $sum.Cells.Item($r, 3).Value2 = $sevNames[$i]; $sum.Cells.Item($r, 7).Formula = "=COUNTIF('Raw Data'!`$E`$2:`$E`$$RAWN,C$r)"; $sum.Cells.Item($r, 8).Formula = "=`$G$r/`$G`$$sevTot" }
  $sum.Cells.Item($sevTot, 7).Formula = "=SUM(G${sevFirst}:G$sevLast)"; $sum.Cells.Item($sevTot, 8).Formula = "=SUM(H${sevFirst}:H$sevLast)"
  for ($i = 0; $i -lt $qaNames.Count; $i++) { $r = $qaFirst + $i; $sum.Cells.Item($r, 3).Value2 = $qaNames[$i]; $sum.Cells.Item($r, 7).Formula = "=COUNTIF('Raw Data'!`$O`$2:`$O`$$RAWN,C$r)"; $sum.Cells.Item($r, 8).Formula = "=`$G$r/`$G`$$qaTot" }
  $sum.Cells.Item($qaTot, 7).Formula = "=SUM(G${qaFirst}:G$qaLast)"; $sum.Cells.Item($qaTot, 8).Formula = "=SUM(H${qaFirst}:H$qaLast)"
  $sum.Range("H11:H33").ClearContents() | Out-Null
  foreach ($r in 11..33) { $sum.Cells.Item($r, 8).Formula = "=IF(G`$34=0,0,G$r/G`$34)" }
  foreach ($r in 39..50) { $sum.Cells.Item($r, 8).Formula = "=IF(G`$51=0,0,G$r/G`$51)" }

  # ---------- Charts ----------
  $sn = $sum.Name
  $cos = @($qr.ChartObjects() | Sort-Object { $_.TopLeftCell.Row })
  $catN = [Math]::Max(1, [Math]::Min(5, @($ds.byCategory).Count))
  $rcN = [Math]::Max(1, [Math]::Min(5, @($ds.byRoot).Count))
  $specs = @(
    @{ x = "='$sn'!`$C`$11:`$C`$$(10 + $catN)"; y = "='$sn'!`$G`$11:`$G`$$(10 + $catN)" },
    @{ x = "='$sn'!`$C`$39:`$C`$$(38 + $rcN)"; y = "='$sn'!`$G`$39:`$G`$$(38 + $rcN)" },
    @{ x = "='$sn'!`$C`$${qaFirst}:`$C`$$($qaFirst + [Math]::Max(1, $qaNames.Count) - 1)"; y = "='$sn'!`$G`$${qaFirst}:`$G`$$($qaFirst + [Math]::Max(1, $qaNames.Count) - 1)" },
    @{ x = "='$sn'!`$C`$${sevFirst}:`$C`$$($sevFirst + [Math]::Max(1, $sevNames.Count) - 1)"; y = "='$sn'!`$G`$${sevFirst}:`$G`$$($sevFirst + [Math]::Max(1, $sevNames.Count) - 1)" }
  )
  for ($i = 0; $i -lt 4; $i++) {
    $s = $cos[$i].Chart.SeriesCollection(1)
    $s.XValues = $specs[$i].x; $s.Values = $specs[$i].y
  }

  # ---------- Quality Report sheet ----------
  $prevPct = if ($ds.previous) { [double]$ds.previous.pct } else { 'NA' }
  if ($ds.previous) { $qr.Range('A13').Formula = ([double]$ds.previous.pct).ToString('R', [Globalization.CultureInfo]::InvariantCulture) } else { $qr.Range('A13').Formula = 'NA' }
  $qr.Range('V13').Formula = (N $cfg.allowableBackjobPct)
  $qr.Range('AL11').Formula = '=IFS(AND(ISNUMBER(A13),Z13<A13,Z13<=5%),"Achieved - Improved",Z13<=4.5%,"Achieved",AND(Z13>4.5%,Z13<=5%),"Near Threshold",AND(Z13>5%,Z13<=6%),"Minor Variance",Z13>6%,"Significant Variance",TRUE,"")'
  $qr.Range('A18').Value2 = [string]$ds.conclusion
  $qr.Range('A18').VerticalAlignment = -4160
  $qr.Range('A18').WrapText = $true
  $qr.Range('A18:A25').EntireRow.RowHeight = 18
  for ($i = 0; $i -lt 3; $i++) {
    $m = $ds.monthly[$i]; $r = 33 + $i
    $qr.Range("I$r").Value2 = [string]$m.month; $qr.Range("Q$r").Formula = (N $m.supported); $qr.Range("X$r").Formula = (N $m.recurring)
  }
  function Fill-Top($ws, $firstRow, $items, $kind) {
    $ws.Range("A${firstRow}:AW${firstRow}").Copy() | Out-Null
    if ($items.Count -gt 1) { $ws.Range("A$($firstRow + 1):AW$($firstRow + $items.Count - 1)").PasteSpecial(-4122) | Out-Null }
    for ($i = 0; $i -lt $items.Count; $i++) {
      $r = $firstRow + $i; $it = $items[$i]
      $ws.Range("B$r").Value2 = [string]$it.name; $ws.Range("L$r").Formula = (N $it.count)
      $ws.Range("O$r").Value2 = [string]$it.reason; $ws.Range("AF$r").Value2 = [string]$it.action
      Set-Rows-Height $ws $r @{ 'O' = [string]$it.reason; 'AF' = [string]$it.action }
    }
  }
  Fill-Top $qr 73 @($ds.topCategory) 'cat'
  Fill-Top $qr 105 @($ds.topRoot) 'rc'
  Fill-Top $qr 138 @($ds.topQA) 'qa'
  # Testing remarks
  $qr.Range('D195:AT201').Merge()
  $qr.Range('D195').Value2 = [string]$ds.remarks
  $qr.Range('D195').WrapText = $true; $qr.Range('D195').VerticalAlignment = -4160

  # ---------- Bug Transition Table ----------
  $days = @($ds.daily)
  $d = [Math]::Max(1, $days.Count)
  $extra = $d - 11
  if ($extra -gt 0) {
    for ($i = 0; $i -lt $extra; $i++) { $bt.Rows(8).Copy() | Out-Null; $bt.Rows(9).Insert(-4121) | Out-Null }
  } elseif ($extra -lt 0) { $bt.Range("A$(7 + $d):A17").EntireRow.Delete() | Out-Null }
  $last = 6 + $d; $tot = $last + 1
  for ($i = 0; $i -lt $days.Count; $i++) {
    $r = 7 + $i; $x = $days[$i]; $dt = ([datetime]$x.date).ToOADate()
    $bt.Range("K$r").Formula = (N $dt); $bt.Range("O$r").Formula = (N $dt); $bt.Range("K${r}:O$r").NumberFormat = 'mmm d, yyyy'
    $bt.Range("S$r").Value2 = [string]$x.testingLevel
    $bt.Range("Z$r").Formula = (N $x.newCount); $bt.Range("AB$r").Formula = (N $x.resolved); $bt.Range("AD$r").Formula = (N $x.forDropped)
    $bt.Range("AC$r").Formula = "=SUM(`$AD`$7:`$AD$r)"; $bt.Range("AE$r").Formula = "=SUM(`$AB`$7:`$AB$r)"; $bt.Range("AF$r").Formula = "=SUM(`$Z`$7:`$AA$r)"
    $bt.Range("AG$r").Formula = (N 0); $bt.Range("AH$r").Formula = (N $x.checkpoint)
    $bt.Range("AI$r").Formula = (N ($x.fixInadequate - $x.recurring)); $bt.Range("AJ$r").Formula = (N $x.recurring)
    $bt.Range("AK$r").Formula = "=SUM(AG${r}:AJ$r)"
  }
  foreach ($c in 'Z','AB','AD','AG','AH','AI','AJ','AK') { $bt.Range("${c}$tot").Formula = "=SUM(${c}7:${c}$last)" }
  foreach ($c in 'AC','AE','AF') { $bt.Range("${c}$tot").Formula = "=${c}$last" }
  foreach ($co in $qr.ChartObjects()) {
    if ($co.Chart.ChartType -eq 4) {
      foreach ($s in $co.Chart.SeriesCollection()) { $s.Formula = ($s.Formula -replace '\$17\b', ('$' + $last)) }
    }
  }

  # ---------- Lessons learned ----------
  $ll = $wb.Worksheets.Item('Lessons Learned')
  $ll.Range('B3').Value2 = "LESSONS LEARNED - $($ds.quarter.label) (DRAFT)"
  $ll.Range('C5:C12').ClearContents() | Out-Null
  $k = 5; foreach ($t in $ds.lessons) { $ll.Range("C$k").Value2 = ' - ' + $t; $k++ }

  # ---------- Cover / Revision History ----------
  $cv = $wb.Worksheets.Item('Cover'); $rh = $wb.Worksheets.Item('Revision History')
  $cv.Range('J6').Value2 = [string]$ds.project
  $cv.Range('V25').Value2 = " $ModifiedBy - $stamp"
  $rh.Range('A5').Value2 = 1.0; $rh.Range('A5').NumberFormat = '0.00'
  $rh.Range('C5').Value2 = " $ModifiedBy"; $rh.Range('I5').Value2 = $stamp
  $rh.Range('N5').Value2 = "Initial draft of the $($ds.quarter.label) Quality Report ($($ds.quarter.start) to $($ds.quarter.end), end exclusive). Auto-generated from TFS ISSUE tickets; reasons, action items and root causes are drafts for team review."

  # ---------- Supported Tickets sheet ----------
  $st = $wb.Worksheets.Add([Type]::Missing, $wb.Worksheets.Item($wb.Worksheets.Count))
  $st.Name = 'Supported Tickets'
  $sup = @($ds.supported); $m = $sup.Count
  $h2 = 'Ticket ID','Title','Type','Category','Severity','Module','Created','First QA Status in Quarter','First QA Date','Month Counted','Current Status','Current State','Recurring (Fix Inadequate)'
  for ($i = 0; $i -lt $h2.Count; $i++) { $st.Cells.Item(1, $i + 1).Value2 = $h2[$i] }
  $recIds = @{}; foreach ($r in $rows) { $recIds[[string]$r.id] = $true }
  if ($m -gt 0) {
    $b = New-Object 'object[,]' $m, 13
    for ($i = 0; $i -lt $m; $i++) {
      $s = $sup[$i]
      $b[$i,0] = [string]$s.id; $b[$i,1] = Txt $s.title; $b[$i,2] = [string]$s.type; $b[$i,3] = [string]$s.category; $b[$i,4] = [string]$s.severity; $b[$i,5] = [string]$s.module
      $b[$i,6] = [string]$s.created; $b[$i,7] = [string]$s.firstQaStatus; $b[$i,8] = [string]$s.firstQaAt; $b[$i,9] = [string]$s.month
      $b[$i,10] = [string]$s.status; $b[$i,11] = [string]$s.state; $b[$i,12] = $(if ($recIds.ContainsKey([string]$s.id)) { 'Yes' } else { 'No' })
    }
    Set-Block $st.Range("A2:M$($m + 1)") $b
    $st.Range("G2:G$($m + 1)").NumberFormat = 'yyyy-mm-dd'; $st.Range("I2:I$($m + 1)").NumberFormat = 'yyyy-mm-dd'
  }
  $st.Range('A1:M1').Font.Bold = $true; $st.Range('A1:M1').Interior.Color = 0xE6D9C5
  $st.Columns('A').ColumnWidth = 10; $st.Columns('B').ColumnWidth = 70; $st.Columns('C:M').ColumnWidth = 20
  $st.Range("A1:M$($m + 1)").AutoFilter() | Out-Null
  $st.Activate(); $xl.ActiveWindow.SplitRow = 1; $xl.ActiveWindow.FreezePanes = $true

  $wb.Worksheets.Item('Cover').Activate()
  $xl.CalculateFull()
  $wb.Save()
  $res = [ordered]@{
    F13 = $qr.Range('F13').Value2; P13 = $qr.Range('P13').Value2; Z13 = $qr.Range('Z13').Value2; AL11 = $qr.Range('AL11').Text; AD13 = $qr.Range('AD13').Text
    catTotal = $sum.Range('G34').Value2; rcTotal = $sum.Range('G51').Value2; sevTotal = $sum.Cells.Item($sevTot, 7).Value2; qaTotal = $sum.Cells.Item($qaTot, 7).Value2
    btNew = $bt.Range("Z$tot").Value2; btFixInadequate = $bt.Range("AI$tot").Value2; btRecurring = $bt.Range("AJ$tot").Value2; rawRows = $n; supportedRows = $m
  }
  $wb.Close($true)
  $res | ConvertTo-Json -Compress
} catch {
  Write-Host ('ERROR line ' + $_.InvocationInfo.ScriptLineNumber + ': ' + $_.InvocationInfo.Line.Trim() + ' -> ' + $_.Exception.Message)
  throw
} finally {
  $xl.Quit(); [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
}

