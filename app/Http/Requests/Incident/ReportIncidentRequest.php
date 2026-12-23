<?php

namespace App\Http\Requests\Incident;

use Illuminate\Foundation\Http\FormRequest;

class ReportIncidentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'material_id' => ['required', 'integer', 'exists:materials,id'],
            'asset_id' => ['nullable', 'integer', 'exists:material_assets,id'],
            'borrow_issue_item_id' => ['nullable', 'integer', 'exists:borrow_issue_items,id'],
            'incident_type' => ['required', 'string', 'in:DAMAGED,LOST,BROKEN,MISSING_PART,OTHER'],
            'description' => ['required', 'string', 'max:2000'],
            'estimated_cost' => ['nullable', 'numeric', 'gte:0'],
            'compensation_amount' => ['nullable', 'numeric', 'gte:0'],
        ];
    }
}
