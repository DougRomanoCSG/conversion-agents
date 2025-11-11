# VB.NET to ASP.NET Core MVC Conversion Guide

This guide demonstrates how to use the conversion agents to analyze legacy VB.NET Windows Forms code and generate conversion plans for BargeOps.Admin.API and BargeOps.Admin.UI.

## Prerequisites

1. **Conversion Agents**: Ensure the conversion-agents project is available and compiled
2. **Legacy Code Access**: Access to the legacy VB.NET Windows Forms codebase (OnShore project)
3. **Target Projects**: BargeOps.Admin.API and BargeOps.Admin.UI projects ready for new code

## Example: Converting a Facility Search Form

This example shows how to convert `frmFacilitySearch` and `frmFacilityDetail` forms.

### Step 1: Run Form Structure Analyzer

Analyze the search form structure:

```bash
# From the conversion-agents directory
bun run agents/form-structure-analyzer.ts \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilitySearch.vb" \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilitySearch.Designer.vb" \
  --json > .claude/analysis/facility-search-structure.json
```

**Output**: `facility-search-structure.json` containing:
- All form controls (textboxes, dropdowns, buttons, grids)
- Grid column definitions
- Event handlers
- Security patterns

### Step 2: Run Business Logic Extractor

Extract business logic from the FacilityLocation business object:

```bash
bun run agents/business-logic-extractor.ts \
  "C:/source/OnShore/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  "C:/source/OnShore/apps/Onshore.BusinessLogic/Business Objects/Location.vb" \
  > .claude/analysis/facility-business-logic.json
```

**Output**: `facility-business-logic.json` containing:
- All properties with types
- Business rules and validation logic
- CRUD operation patterns

### Step 3: Run Data Access Pattern Analyzer

Analyze data access patterns:

```bash
bun run agents/data-access-pattern-analyzer.ts \
  "C:/source/OnShore/apps/Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb" \
  "C:/source/OnShore/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  > .claude/analysis/facility-data-access.json
```

**Output**: `facility-data-access.json` containing:
- Stored procedure names and parameters
- Search criteria mappings
- Result column mappings
- Data formatting logic

### Step 4: Run Security & Authorization Extractor

Extract security patterns:

```bash
bun run agents/security-authorization-extractor.ts \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilitySearch.vb" \
  > .claude/analysis/facility-security.json
```

**Output**: `facility-security.json` containing:
- Permission requirements
- Button type mappings
- Grid action permissions

### Step 5: Run Detail Form Tab Analyzer (if applicable)

For detail forms with tabs:

```bash
bun run agents/detail-form-tab-analyzer.ts \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilityDetail.vb" \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilityDetail.Designer.vb" \
  > .claude/analysis/facility-detail-tabs.json
```

**Output**: `facility-detail-tabs.json` containing:
- Tab structure
- Controls per tab
- Related entity grids

### Step 6: Run Related Entity Analyzer

Analyze related entities:

```bash
bun run agents/related-entity-analyzer.ts \
  "C:/source/OnShore/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilityDetail.vb" \
  > .claude/analysis/facility-related-entities.json
```

**Output**: `facility-related-entities.json` containing:
- Related entity relationships
- Child collection properties
- CRUD methods for related entities

### Step 7: Run Validation Rule Extractor

Extract validation rules:

```bash
bun run agents/validation-rule-extractor.ts \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilitySearch.vb" \
  "C:/source/OnShore/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  > .claude/analysis/facility-validation.json
```

**Output**: `facility-validation.json` containing:
- Form validation methods
- Business rule validations
- Field-level validations

### Step 8: Run Form Workflow Analyzer

Analyze workflows:

```bash
bun run agents/form-workflow-analyzer.ts \
  "C:/source/OnShore/apps/Onshore/Forms/frmFacilitySearch.vb" \
  > .claude/analysis/facility-workflow.json
```

**Output**: `facility-workflow.json` containing:
- Form initialization workflows
- Search workflows
- Add/Edit/Delete workflows

### Step 9: Run UI Component Mapper

Map legacy controls to modern components:

```bash
bun run agents/ui-component-mapper.ts \
  .claude/analysis/facility-search-structure.json \
  > .claude/analysis/facility-ui-mapping.json
```

**Output**: `facility-ui-mapping.json` containing:
- Legacy to modern component mappings
- DataTables configuration
- Bootstrap component mappings

### Step 10: Generate Conversion Templates

Generate complete conversion plan and code templates:

```bash
bun run agents/conversion-template-generator.ts \
  .claude/analysis \
  Boat \
  > .claude/conversion-plan/FacilityConversion.md
```

**Output**: `FacilityConversion.md` containing:
- Complete conversion plan
- Code templates for all layers
- Implementation tasks

## Using the Extracted Data

### 1. Review the Conversion Plan

Open the generated conversion plan markdown file and review:
- Architecture decisions
- Implementation phases
- Task breakdown
- Code templates

### 2. Create Domain DTOs

Based on `facility-business-logic.json`, create:

**File**: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Domain/Models/FacilityDto.cs`
```csharp
// Follow Crewing BoatDto pattern
public class FacilityDto
{
    public int LocationID { get; set; }
    public string Name { get; set; }
    // ... other properties from extracted data
}
```

**File**: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Domain/Models/FacilityListDto.cs`
```csharp
// Follow Crewing BoatListDto pattern with [Sortable] and [Filterable]
[Sortable]
[Filterable]
public class FacilityListDto : UnitTowBase
{
    public int LocationID { get; set; }
    [Filterable]
    [Sortable]
    public string Name { get; set; }
    // ... other properties
}
```

### 3. Create Infrastructure Models

**File**: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Infrastructure/Models/Facility.cs`
```csharp
// Follow Crewing Boat pattern
public class Facility
{
    public int LocationID { get; set; }
    public string Name { get; set; }
    // ... other properties matching database columns
}
```

### 4. Create Repository

**File**: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Infrastructure/Repositories/FacilityRepository.cs`
```csharp
// Follow Crewing BoatRepository pattern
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
    
    // ... other methods following Crewing patterns
}
```

### 5. Create Service

**File**: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Api/Services/FacilityService.cs`
```csharp
// Follow Crewing BoatService pattern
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
    
    // ... other methods following Crewing patterns
}
```

### 6. Create API Controller

**File**: `C:/source/BargeOps/BargeOps.Admin.API/src/Admin.Api/Controllers/FacilityController.cs`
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
    
    // ... other endpoints following Crewing patterns
}
```

### 7. Create UI Models

**File**: `C:/source/BargeOps/BargeOps.Admin.UI/Models/FacilitySearchModel.cs`
```csharp
// Follow Crewing BoatSearchModel pattern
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
            // ... other fields from extracted data
        };
    }
}
```

### 8. Create UI Service

**File**: `C:/source/BargeOps/BargeOps.Admin.UI/Services/FacilityService.cs`
```csharp
// Follow Crewing BoatService pattern (UI)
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
        
        // ... build filters from extracted data
        
        var response = await GetClient().PostAsJsonAsync(_baseUrl + "filter", listRequest);
        response.EnsureSuccessStatusCode();
        var stringResult = await response.Content.ReadAsStringAsync();
        var data = JsonConvert.DeserializeObject<RootObject<FacilitySearchModel>>(stringResult).Data;
        return data.ToList();
    }
}
```

### 9. Create UI Controllers

**File**: `C:/source/BargeOps/BargeOps.Admin.UI/Controllers/FacilitySearchController.cs`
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

### 10. Create Views

**File**: `C:/source/BargeOps/BargeOps.Admin.UI/Views/FacilitySearch/FacilityIndex.cshtml`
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

**File**: `C:/source/BargeOps/BargeOps.Admin.UI/Views/FacilitySearch/_FacilitySearch.cshtml`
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

**File**: `C:/source/BargeOps/BargeOps.Admin.UI/Views/FacilitySearch/_FacilitySearchResults.cshtml`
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

## Complete Workflow Script

Create a script to run all agents in sequence:

**File**: `convert-facility.sh` (or `convert-facility.ps1` for Windows)

```bash
#!/bin/bash

# Create analysis directory
mkdir -p .claude/analysis
mkdir -p .claude/conversion-plan

# Set paths
ONSHORE_PATH="C:/source/OnShore"
ANALYSIS_PATH=".claude/analysis"

echo "Step 1: Analyzing form structure..."
bun run agents/form-structure-analyzer.ts \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.Designer.vb" \
  --json > "$ANALYSIS_PATH/facility-search-structure.json"

echo "Step 2: Extracting business logic..."
bun run agents/business-logic-extractor.ts \
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/Location.vb" \
  > "$ANALYSIS_PATH/facility-business-logic.json"

echo "Step 3: Analyzing data access patterns..."
bun run agents/data-access-pattern-analyzer.ts \
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Lists/FacilityLocationSearch.vb" \
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  > "$ANALYSIS_PATH/facility-data-access.json"

echo "Step 4: Extracting security patterns..."
bun run agents/security-authorization-extractor.ts \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" \
  > "$ANALYSIS_PATH/facility-security.json"

echo "Step 5: Analyzing detail form tabs..."
bun run agents/detail-form-tab-analyzer.ts \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilityDetail.vb" \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilityDetail.Designer.vb" \
  > "$ANALYSIS_PATH/facility-detail-tabs.json"

echo "Step 6: Analyzing related entities..."
bun run agents/related-entity-analyzer.ts \
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilityDetail.vb" \
  > "$ANALYSIS_PATH/facility-related-entities.json"

echo "Step 7: Extracting validation rules..."
bun run agents/validation-rule-extractor.ts \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" \
  "$ONSHORE_PATH/apps/Onshore.BusinessLogic/Business Objects/FacilityLocation.vb" \
  > "$ANALYSIS_PATH/facility-validation.json"

echo "Step 8: Analyzing workflows..."
bun run agents/form-workflow-analyzer.ts \
  "$ONSHORE_PATH/apps/Onshore/Forms/frmFacilitySearch.vb" \
  > "$ANALYSIS_PATH/facility-workflow.json"

echo "Step 9: Mapping UI components..."
bun run agents/ui-component-mapper.ts \
  "$ANALYSIS_PATH/facility-search-structure.json" \
  > "$ANALYSIS_PATH/facility-ui-mapping.json"

echo "Step 10: Generating conversion plan..."
bun run agents/conversion-template-generator.ts \
  "$ANALYSIS_PATH" \
  Boat \
  > .claude/conversion-plan/FacilityConversion.md

echo "Conversion analysis complete! Review .claude/conversion-plan/FacilityConversion.md"
```

## Next Steps

1. **Review Generated Plan**: Open `.claude/conversion-plan/FacilityConversion.md` and review the conversion plan
2. **Implement API Layer**: Create DTOs, repositories, services, and controllers in Admin.API
3. **Implement UI Layer**: Create models, services, controllers, and views in Admin.UI
4. **Test**: Test each layer independently, then integration test
5. **Deploy**: Follow your deployment process

## Tips

- **Run agents incrementally**: Start with form structure and business logic, then add other analyses as needed
- **Review extracted JSON**: Check the JSON output to ensure all data is captured correctly
- **Reference Crewing patterns**: Always refer to Crewing project patterns when implementing
- **Use stored procedure analysis**: Reference stored procedure analysis documents for database details
- **Iterate**: Run agents multiple times if you discover missing information

## Troubleshooting

- **File not found**: Ensure paths to legacy code are correct
- **JSON parsing errors**: Check that agents output valid JSON
- **Missing data**: Run additional agents or provide more context files
- **Pattern mismatches**: Review Crewing project code to understand patterns better

