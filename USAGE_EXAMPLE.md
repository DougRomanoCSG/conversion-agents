# Conversion Agents Usage Example

This guide demonstrates how to use the conversion agents from within the BargeOps.Admin.API and BargeOps.Admin.UI projects.

## Prerequisites

- Conversion agents project at: `C:/source/agents/conversion-agents`
- Access to legacy VB.NET codebase at: `C:/source/OnShore`
- Bun runtime installed

## Example: Converting Facility Forms

### Step 1: Navigate to Your Project

```powershell
# For API project
cd C:/source/BargeOps/BargeOps.Admin.API

# OR for UI project
cd C:/source/BargeOps/BargeOps.Admin.UI
```

### Step 2: Create Analysis Directory

```powershell
mkdir -p .claude/analysis
mkdir -p .claude/conversion-plan
```

### Step 3: Run Conversion Agents

Create a PowerShell script `convert-facility.ps1`:

```powershell
# Set paths
$ONSHORE_PATH = "C:/source/OnShore"
$AGENTS_PATH = "C:/source/agents/conversion-agents"
$ANALYSIS_PATH = ".claude/analysis"

# Create directories
New-Item -ItemType Directory -Force -Path $ANALYSIS_PATH | Out-Null
New-Item -ItemType Directory -Force -Path ".claude/conversion-plan" | Out-Null

Write-Host "=== Facility Conversion Analysis ===" -ForegroundColor Cyan
Write-Host ""

# Step 1: Form Structure
Write-Host "[1/10] Analyzing form structure..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/form-structure-analyzer.ts" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.Designer.vb" `
  --json | Out-File -FilePath "$ANALYSIS_PATH/facility-search-structure.json" -Encoding utf8

# Step 2: Business Logic
Write-Host "[2/10] Extracting business logic..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/business-logic-extractor.ts" `
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" `
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/Location.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-business-logic.json" -Encoding utf8

# Step 3: Data Access
Write-Host "[3/10] Analyzing data access patterns..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/data-access-pattern-analyzer.ts" `
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb" `
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-data-access.json" -Encoding utf8

# Step 4: Security
Write-Host "[4/10] Extracting security patterns..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/security-authorization-extractor.ts" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-security.json" -Encoding utf8

# Step 5: Detail Form Tabs
Write-Host "[5/10] Analyzing detail form tabs..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/detail-form-tab-analyzer.ts" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilityDetail.vb" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilityDetail.Designer.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-detail-tabs.json" -Encoding utf8

# Step 6: Related Entities
Write-Host "[6/10] Analyzing related entities..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/related-entity-analyzer.ts" `
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilityDetail.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-related-entities.json" -Encoding utf8

# Step 7: Validation Rules
Write-Host "[7/10] Extracting validation rules..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/validation-rule-extractor.ts" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" `
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-validation.json" -Encoding utf8

# Step 8: Workflows
Write-Host "[8/10] Analyzing workflows..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/form-workflow-analyzer.ts" `
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-workflow.json" -Encoding utf8

# Step 9: UI Component Mapping
Write-Host "[9/10] Mapping UI components..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/ui-component-mapper.ts" `
  "$ANALYSIS_PATH/facility-search-structure.json" `
  | Out-File -FilePath "$ANALYSIS_PATH/facility-ui-mapping.json" -Encoding utf8

# Step 10: Generate Conversion Plan
Write-Host "[10/10] Generating conversion plan..." -ForegroundColor Yellow
& bun run "$AGENTS_PATH/agents/conversion-template-generator.ts" `
  "$ANALYSIS_PATH" `
  Boat `
  | Out-File -FilePath ".claude/conversion-plan/FacilityConversion.md" -Encoding utf8

Write-Host ""
Write-Host "=== Analysis Complete ===" -ForegroundColor Green
Write-Host "Review extracted data in: $ANALYSIS_PATH" -ForegroundColor Cyan
Write-Host "Review conversion plan: .claude/conversion-plan/FacilityConversion.md" -ForegroundColor Cyan
```

### Step 4: Execute the Script

```powershell
.\convert-facility.ps1
```

## Output Files

After running the script, you'll have:

```
.claude/
├── analysis/
│   ├── facility-search-structure.json      # Form controls, grids, events
│   ├── facility-business-logic.json         # Properties, rules, validation
│   ├── facility-data-access.json            # Stored procedures, queries
│   ├── facility-security.json                # Permissions, authorization
│   ├── facility-detail-tabs.json            # Tab structure, related entities
│   ├── facility-related-entities.json       # Child entities, relationships
│   ├── facility-validation.json             # Validation rules
│   ├── facility-workflow.json               # Workflows, state management
│   └── facility-ui-mapping.json             # UI component mappings
└── conversion-plan/
    └── FacilityConversion.md                # Complete conversion plan
```

## Using the Extracted Data

### 1. Review the Conversion Plan

Open `.claude/conversion-plan/FacilityConversion.md` to see:
- Complete conversion plan with phases
- Code templates for all layers
- Implementation tasks
- File locations

### 2. Implement API Layer (BargeOps.Admin.API)

Based on the extracted data, create files following Crewing patterns:

#### Create DTOs

**File**: `src/Admin.Domain/Models/FacilityDto.cs`
```csharp
// Follow Crewing BoatDto pattern
namespace Admin.Domain.Models
{
    public class FacilityDto
    {
        public int LocationID { get; set; }
        public string Name { get; set; }
        public string ShortName { get; set; }
        // ... properties from facility-business-logic.json
    }
}
```

**File**: `src/Admin.Domain/Models/FacilityListDto.cs`
```csharp
// Follow Crewing BoatListDto pattern
using Csg.ListQuery;

namespace Admin.Domain.Models
{
    [Sortable]
    [Filterable]
    public class FacilityListDto : UnitTowBase
    {
        public int LocationID { get; set; }
        
        [Filterable]
        [Sortable]
        public string Name { get; set; }
        
        // ... properties from facility-business-logic.json
    }
}
```

#### Create Infrastructure Model

**File**: `src/Admin.Infrastructure/Models/Facility.cs`
```csharp
// Follow Crewing Boat pattern
namespace Admin.Infrastructure.Models
{
    public class Facility
    {
        public int LocationID { get; set; }
        public string Name { get; set; }
        // ... properties matching database columns
    }
}
```

#### Create Repository

**File**: `src/Admin.Infrastructure/Repositories/FacilityRepository.cs`
```csharp
// Follow Crewing BoatRepository pattern
using Csg.Data;
using Csg.ListQuery;
using Admin.Infrastructure.Models;

namespace Admin.Infrastructure.Repositories
{
    public class FacilityRepository : IFacilityRepository
    {
        private readonly DbHelper _db;
        
        public async Task<ListQueryResult<FacilityList>> ListAsync(ListQueryDefinition queryDefinition)
        {
            var sql = SqlText.GetFacilityList;
            var query = await _db.CreateQueryBuilderAsync(sql);
            return await query.ListQuery(queryDefinition)
               .ValidateWith<FacilityList>()
               .GetResultAsync<FacilityList>();
        }
        
        // ... other methods from facility-data-access.json
    }
}
```

#### Add SQL to SqlText

**File**: `src/Admin.Infrastructure/SqlText.cs`
```csharp
// Add SQL queries from facility-data-access.json
public static class SqlText
{
    public const string GetFacilityList = @"
        SELECT LocationID, Name, ShortName, ...
        FROM [dbo].[Location] l
        INNER JOIN [dbo].[FacilityLocation] fl ON l.LocationID = fl.LocationID
        WHERE l.LocationType = 'Facility'";
    
    // ... other queries from facility-data-access.json
}
```

#### Create Service

**File**: `src/Admin.Api/Services/FacilityService.cs`
```csharp
// Follow Crewing BoatService pattern
namespace Admin.Api.Services
{
    public class FacilityService : IFacilityService
    {
        private readonly IObjectMapper _mapper;
        private readonly IUnitOfWork _unitOfWork;
        
        public async Task<FacilityDto> GetFacilityByLocationID(int locationID)
        {
            var facility = await _unitOfWork.FacilityRepository.FindFacilityAsync(locationID);
            var dto = new FacilityDto();
            _mapper.Map(facility, dto);
            return dto;
        }
        
        // ... other methods from facility-business-logic.json
    }
}
```

#### Create Controller

**File**: `src/Admin.Api/Controllers/FacilityController.cs`
```csharp
// Follow Crewing BoatController pattern
[Authorize]
[Route("api/[controller]")]
[ApiController]
public class FacilityController : ApiControllerBase
{
    private readonly IFacilityService _facilityService;
    private readonly IUnitOfWork _unitOfWork;
    
    [HttpGet("filter", Name = "ListFacility")]
    public async Task<ActionResult<ListResponse<FacilityListDto>>> List(
        [ModelBinder(typeof(ListRequestQueryStringModelBinder))]
        ListRequest model)
    {
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);
            
        var list = await HandleListRequestAsync<FacilityListDto, FacilityList>(
            model, _unitOfWork.FacilityRepository.ListAsync);
        return list;
    }
    
    // ... other endpoints from facility-workflow.json
}
```

### 3. Implement UI Layer (BargeOps.Admin.UI)

#### Create Search Model

**File**: `Models/FacilitySearchModel.cs`
```csharp
// Follow Crewing BoatSearchModel pattern
namespace Admin.UI.Models
{
    public class FacilitySearchModel : AdminBaseModel<FacilitySearchModel>
    {
        public int LocationID { get; set; }
        public string Name { get; set; }
        public bool? Active { get; set; }
        
        public override IEnumerable<string> GetFields()
        {
            return new List<string>
            {
                "LocationID",
                "Name",
                "Active"
                // ... fields from facility-search-structure.json
            };
        }
    }
}
```

#### Create Service

**File**: `Services/FacilityService.cs`
```csharp
// Follow Crewing BoatService pattern (UI)
namespace Admin.UI.Services
{
    public class FacilityService : AdminBaseService, IFacilityService
    {
        private readonly string _baseUrl = "/api/Facility/";
        
        public async Task<List<FacilitySearchModel>> SearchFacility(FacilitySearchModel searchModel)
        {
            var listRequest = GetListRequest<FacilitySearchModel>();
            
            if (!string.IsNullOrEmpty(searchModel.Name))
                listRequest.Filters.Add(new ListFilter
                {
                    Name = "Name",
                    Operator = ListFilterOperator.Like,
                    Value = searchModel.Name
                });
            
            var response = await GetClient().PostAsJsonAsync(_baseUrl + "filter", listRequest);
            response.EnsureSuccessStatusCode();
            var stringResult = await response.Content.ReadAsStringAsync();
            var data = JsonConvert.DeserializeObject<RootObject<FacilitySearchModel>>(stringResult).Data;
            return data.ToList();
        }
    }
}
```

#### Create Search Controller

**File**: `Controllers/FacilitySearchController.cs`
```csharp
// Follow Crewing BoatSearchController pattern
[Route("[controller]")]
public class FacilitySearchController : AppController
{
    private readonly IFacilityService _facilityService;
    private readonly AppSession _session;
    
    [RequirePermission<AuthPermissions>(AuthPermissions.FacilityManagement, PermissionAccessType.ReadOnly)]
    [HttpGet("FacilityIndex")]
    public async Task<IActionResult> FacilityIndex()
    {
        await InitSessionVariables(_session);
        var model = new FacilitySearchModel();
        return View(model);
    }
    
    [RequirePermission<AuthPermissions>(AuthPermissions.FacilityManagement, PermissionAccessType.ReadOnly)]
    [HttpPost("FacilityTable")]
    public async Task<IActionResult> FacilityTable()
    {
        try
        {
            var name = Request.Form["Name"].FirstOrDefault();
            var active = Request.Form["Active"];
            
            var searchModel = new FacilitySearchModel();
            if (!string.IsNullOrEmpty(name))
                searchModel.Name = name.Replace("\t", "");
            if (!string.IsNullOrEmpty(active))
                searchModel.Active = Convert.ToBoolean(active);
            else
                searchModel.Active = null;
            
            var queryable = await _facilityService.SearchFacility(searchModel);
            var searchPropertySelector = SearchAllModelProperties<FacilitySearchModel>();
            
            return await GetDataTable(queryable, searchPropertySelector);
        }
        catch (Exception ex)
        {
            return BadRequest($"Error Getting Facility Search : {ex.Message}");
        }
    }
}
```

#### Create Views

**File**: `Views/FacilitySearch/FacilityIndex.cshtml`
```html
@model FacilitySearchModel

<div class="container-fluid">
    <div class="row">
        <div class="col-12">
            <partial name="_FacilitySearch" model="Model" />
            <partial name="_FacilitySearchResults" />
        </div>
    </div>
</div>
```

**File**: `Views/FacilitySearch/_FacilitySearch.cshtml`
```html
@model FacilitySearchModel

<div class="card">
    <div class="card-header">
        <h3 class="card-title">Search Facilities</h3>
    </div>
    <div class="card-body">
        <form id="searchForm">
            <div class="row">
                <div class="col-md-3">
                    <label>Facility Name</label>
                    <input asp-for="Name" class="form-control" />
                </div>
                <div class="col-md-3">
                    <div class="form-check form-check-inline">
                        <input asp-for="Active" class="form-check-input" />
                        <label asp-for="Active" class="form-check-label">Active Only</label>
                    </div>
                </div>
            </div>
            <div class="row mt-3">
                <div class="col-12">
                    <button type="button" id="btnSearch" class="btn btn-primary">
                        <i class="fas fa-search"></i> Find
                    </button>
                    <button type="button" id="btnReset" class="btn btn-secondary">
                        <i class="fas fa-undo"></i> Reset
                    </button>
                </div>
            </div>
        </form>
    </div>
</div>
```

**File**: `Views/FacilitySearch/_FacilitySearchResults.cshtml`
```html
<div class="card mt-3">
    <div class="card-header">
        <h3 class="card-title">Facilities</h3>
    </div>
    <div class="card-body">
        <table id="facilityTable" class="table table-striped table-bordered dt-responsive nowrap" style="width:100%">
            <thead>
                <tr>
                    <th>Location ID</th>
                    <th>Name</th>
                    <th>Active</th>
                    <th>Actions</th>
                </tr>
            </thead>
        </table>
    </div>
</div>

<script>
$(document).ready(function() {
    var dataTable = $('#facilityTable').DataTable({
        processing: true,
        serverSide: true,
        stateSave: true,
        ajax: {
            url: '/FacilitySearch/FacilityTable',
            type: 'POST',
            data: function(d) {
                d.name = $('#Name').val();
                d.active = $('#Active').is(':checked');
            }
        },
        columns: [
            { data: 'locationID', visible: false },
            { data: 'name' },
            { data: 'active', render: function(data) {
                return '<input type="checkbox" ' + (data ? 'checked' : '') + ' disabled />';
            }},
            { data: null, render: function(data, type, row) {
                return '<button class="btn btn-sm btn-primary edit-btn" data-id="' + row.locationID + '">Edit</button>';
            }}
        ],
        order: [[1, 'asc']]
    });
    
    $('#btnSearch').click(function() {
        dataTable.ajax.reload();
    });
    
    $('#btnReset').click(function() {
        $('#searchForm')[0].reset();
        dataTable.ajax.reload();
    });
});
</script>
```

## Quick Reference

### Agent Command Template

```powershell
# From Admin.API or Admin.UI project root
& bun run "C:/source/agents/conversion-agents/agents/{agent-name}.ts" `
  "{path-to-legacy-file}" `
  [optional-second-file] `
  [options] `
  | Out-File -FilePath ".claude/analysis/{output-name}.json" -Encoding utf8
```

### Agent Names

1. `form-structure-analyzer.ts` - Form controls, grids, events
2. `business-logic-extractor.ts` - Properties, rules, validation
3. `data-access-pattern-analyzer.ts` - Stored procedures, queries
4. `security-authorization-extractor.ts` - Permissions, authorization
5. `detail-form-tab-analyzer.ts` - Tabs, related entities
6. `related-entity-analyzer.ts` - Child entities, relationships
7. `validation-rule-extractor.ts` - Validation rules
8. `form-workflow-analyzer.ts` - Workflows, state management
9. `ui-component-mapper.ts` - UI component mappings
10. `conversion-template-generator.ts` - Generate conversion plan

### File Paths Reference

**Legacy Code** (OnShore):
- Forms: `C:/source/OnShore/apps/Onshore/Forms/{FormName}.vb`
- Business Objects: `C:/source/OnShore/apps/Onshore.BusinessLogic/Business Objects/{ObjectName}.vb`
- Lists: `C:/source/OnShore/apps/Onshore.BusinessLogic/Lists/{ListName}.vb`

**Target Code** (Admin):
- API DTOs: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Domain/Models/`
- API Controllers: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Api/Controllers/`
- UI Models: `C:/source/BargeOps/BargeOps.Admin.UI/Models/`
- UI Controllers: `C:/source/BargeOps/BargeOps.Admin.UI/Controllers/`
- UI Views: `C:/source/BargeOps/BargeOps.Admin.UI/Views/`

## Tips

1. **Run agents incrementally**: Start with form structure and business logic
2. **Review JSON output**: Check extracted data before proceeding
3. **Reference Crewing patterns**: Always look at Crewing project code
4. **Use conversion plan**: The generated plan provides complete templates
5. **Test incrementally**: Test each layer as you implement

## Troubleshooting

- **Agent not found**: Check path to conversion-agents project
- **File not found**: Verify paths to legacy code
- **JSON errors**: Check agent output format
- **Pattern questions**: Review Crewing project code for examples

