package com.nuvox.erp.modules.students;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/students")
@RequiredArgsConstructor
@Tag(name = "Students", description = "Student Information System (SIS), 360° Profiles & Guardian Linkage")
public class StudentController {

    private final StudentService studentService;

    @GetMapping
    @Operation(summary = "List all students in active campus")
    public ResponseEntity<ApiResponse<List<StudentDTO.Student360Response>>> listStudents(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(studentService.getStudentsByCampus(campusId)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get 360° student profile with academics, attendance and fee summary")
    public ResponseEntity<ApiResponse<StudentDTO.Student360Response>> getStudentProfile(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(studentService.getStudent360(id)));
    }

    @PostMapping
    @Operation(summary = "Register student and link guardian parent")
    public ResponseEntity<ApiResponse<Student>> registerStudent(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @Valid @RequestBody StudentDTO.CreateRequest req) {
        Student student = studentService.createStudent(campusId, req);
        return new ResponseEntity<>(ApiResponse.success("Student registered successfully", student), HttpStatus.CREATED);
    }

    @GetMapping("/parent/{parentUserId}")
    @Operation(summary = "Get all children linked to parent for Embedded Child Learning View")
    public ResponseEntity<ApiResponse<List<StudentDTO.Student360Response>>> getChildrenForParent(
            @PathVariable String parentUserId) {
        return ResponseEntity.ok(ApiResponse.success(studentService.getStudentsForParent(parentUserId)));
    }
}

